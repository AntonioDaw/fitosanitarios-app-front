'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { cache } from 'react';
import { requestLaravelWithAuth } from '../laravel-auth';
import { escribirInventario, inventarioApi } from './v2-api';
import { operaciones } from './operaciones';
import type { ResultadoFormulario } from './v2-types';

export async function registrarOperacionInventario(id: number, entrada: unknown): Promise<ResultadoFormulario> {
  const datos = operaciones.safeParse(entrada);
  if (!datos.success) return { ok: false, estado: 422, mensaje: 'Revisa los datos de la operación.', errores: datos.error.flatten().fieldErrors };
  if (!Number.isSafeInteger(id) || id < 1) return { ok: false, estado: 422, mensaje: 'Identificador de inventario inválido.' };
  const { tipo, ...cuerpo } = datos.data;
  if ('adquisicion_id' in cuerpo && cuerpo.adquisicion_id !== undefined && cuerpo.coste_unitario !== undefined) {
    return { ok: false, estado: 422, mensaje: 'Indica la adquisición o el coste unitario.' };
  }
  const ruta = tipo === 'baja_producto' ? `productos/${id}/baja` : `lotes/${id}/${tipo === 'ajuste' ? 'ajustes' : 'baja'}`;
  const r = await escribirInventario(`${inventarioApi}/${ruta}`, 'POST', cuerpo);
  if (r.ok) revalidatePath('/dashboard', 'layout');
  return r;
}

export async function marcarAviso(id: string | null): Promise<ResultadoFormulario> {
  if (id !== null && !z.string().uuid().safeParse(id).success) return { ok: false, estado: 422, mensaje: 'Aviso inválido.' };
  const r = await escribirInventario(`${inventarioApi}/notificaciones/${id === null ? 'leidas' : `${id}/leida`}`, 'PATCH', {});
  if (r.ok) revalidatePath('/dashboard', 'layout');
  return r;
}

const leerAvisosEnRender = cache(async (): Promise<number | null> => {
  const session = await auth();
  if (session?.user.role !== 'admin') return null;
  try {
    const response = await requestLaravelWithAuth(`${inventarioApi}/notificaciones/no-leidas`);
    if (!response.ok) return null;
    const r: { data: { no_leidas: number } } = await response.json();
    return r.data.no_leidas;
  } catch {
    return null;
  }
});

/** Deduplica la lectura simultánea del layout y el panel dentro del mismo render. */
export async function contarAvisos(): Promise<number | null> {
  return leerAvisosEnRender();
}
