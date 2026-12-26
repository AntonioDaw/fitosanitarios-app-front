'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { requestLaravelWithAuth } from '../laravel-auth';
import { cambioEstadoResource, parcelaResource, sectorResource } from '../legacy-contracts';
import { validId } from '../crud-responses';
import { motivoDesactivacion, motivoReactivacion, plantacion, resultadoDesplantacion, resultadoPlantacion } from './contratos';
import { z } from 'zod';

export type ResultadoTerritorio = { ok: true; mensaje: string } | { ok: false; estado?: number; mensaje: string; actualizar?: boolean };

const mensajes: Record<string, string> = {
  PARCELA_INACTIVA: 'La parcela está inactiva. Actualiza los datos.',
  SECTOR_INACTIVO: 'Uno de los sectores está inactivo. Actualiza la selección.',
  SECTOR_NO_DISPONIBLE: 'El sector ya no está disponible. Actualiza los datos.',
  SECTOR_OCUPADO: 'Uno de los sectores ya está plantado. Actualiza la selección.',
  SECTOR_VACIO: 'El sector ya está vacío. Actualiza los datos.',
  SECTOR_AMBIGUO: 'El sector tiene varias variedades y requiere revisión.',
};

/** Solo se confirma la operación cuando el cuerpo de Laravel coincide con el contrato esperado. */
async function ejecutar(ruta: string, cuerpo: object, esquema: z.ZodType, conEvento = false): Promise<ResultadoTerritorio> {
  const session = await auth();
  if (!session) return { ok: false, estado: 401, mensaje: 'Vuelve a iniciar sesión.' };
  if (session.user.role !== 'admin') return { ok: false, estado: 403, mensaje: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth(ruta, { method: 'POST', body: JSON.stringify(cuerpo) });
    if (!response.ok) {
      const body = response.status === 409 || response.status === 422 || response.status === 400
        ? await response.json().catch(() => null) : null;
      const code = typeof body?.code === 'string' ? body.code : '';
      const mensaje = response.status === 409
        ? mensajes[code] ?? 'El estado cambió. Actualiza los datos antes de repetir la operación.'
        : response.status === 422 ? 'Revisa los datos enviados.'
          : response.status === 401 ? 'Vuelve a iniciar sesión.'
            : response.status === 403 ? 'No tienes permiso para esta operación.'
              : response.status === 404 ? 'El recurso ya no está disponible.'
                : response.status === 400 ? mensajes[code] ?? 'El sector ya está plantado.'
                  : 'El servidor no pudo completar la operación.';
      return { ok: false, estado: response.status, mensaje, actualizar: response.status === 409 || response.status === 404 || response.status === 400 };
    }
    const json: unknown = await response.json().catch(() => null);
    const parsed = z.object({ status: z.literal('success'), data: esquema,
      ...(conEvento ? { cambio_estado: cambioEstadoResource } : {}),
    }).safeParse(json);
    if (!parsed.success) return { ok: false, mensaje: 'No se pudo verificar la respuesta. Consulta el estado antes de repetir la operación.', actualizar: true };
    revalidatePath('/dashboard/parcelas', 'layout');
    revalidatePath('/dashboard/cultivos/plantar');
    revalidatePath('/dashboard/sectores');
    return { ok: true, mensaje: 'Operación confirmada.' };
  } catch {
    return { ok: false, mensaje: 'No se recibió confirmación. Consulta el estado antes de repetir la operación.', actualizar: true };
  }
}

export async function plantarSectores(input: unknown): Promise<ResultadoTerritorio> {
  const parsed = plantacion.safeParse(input);
  if (!parsed.success) return { ok: false, estado: 422, mensaje: 'Selecciona una variedad y entre 1 y 250 sectores distintos de una parcela.' };
  const { parcela_id, cultivo_id, sector_ids } = parsed.data;
  return ejecutar(`/api/parcelas/${parcela_id}/plantar-sectores`, { cultivo_id, sector_ids }, resultadoPlantacion);
}

export async function desplantarSector(id: number): Promise<ResultadoTerritorio> {
  if (!validId(id)) return { ok: false, estado: 422, mensaje: 'Identificador de sector inválido.' };
  return ejecutar(`/api/sectores/${id}/desplantar`, {}, resultadoDesplantacion);
}

export async function cambiarEstadoTerritorio(tipo: 'parcelas' | 'sectores', id: number, activo: boolean, motivo: string): Promise<ResultadoTerritorio> {
  if (!validId(id) || (tipo !== 'parcelas' && tipo !== 'sectores') || typeof activo !== 'boolean') {
    return { ok: false, estado: 422, mensaje: 'Datos territoriales inválidos.' };
  }
  const parsed = (activo ? motivoReactivacion : motivoDesactivacion).safeParse(motivo);
  if (!parsed.success) return { ok: false, estado: 422, mensaje: parsed.error.issues[0]?.message ?? 'Motivo inválido.' };
  return ejecutar(`/api/${tipo}/${id}/${activo ? 'reactivar' : 'desactivar'}`, { motivo: parsed.data },
    tipo === 'parcelas' ? parcelaResource : sectorResource, true);
}
