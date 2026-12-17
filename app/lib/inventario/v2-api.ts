import 'server-only';

import { notFound, redirect } from 'next/navigation';
import { auth } from '@/auth';
import { requestLaravelWithAuth } from '../laravel-auth';
import type { ResultadoFormulario } from './v2-types';
import { leerDatosV2, leerErrorV2, recepcionV2 } from '../v2-response-contracts';
import { z } from 'zod';

export const inventarioApi = '/api/v2/inventario';

/** Exige sesión y, opcionalmente, rol administrador antes de mostrar inventario económico. */
export async function usuarioInventario(admin = false) {
  const session = await auth();
  if (!session) redirect('/login');
  if (admin && session.user.role !== 'admin') redirect('/nopermitido');
  return session.user;
}

/** Lee una respuesta autenticada; los esquemas se aplican en fronteras críticas y los estados de acceso se traducen a rutas. */
export async function leerInventario<T>(ruta: string, parametros?: URLSearchParams, esquema?: z.ZodTypeAny): Promise<T> {
  const response = await requestLaravelWithAuth(parametros?.size ? `${ruta}?${parametros}` : ruta);
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/nopermitido');
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error('No se pudo consultar el inventario.');
  const cuerpo: unknown = await response.json();
  if (esquema) {
    const datos = esquema.safeParse(cuerpo);
    if (!datos.success) throw new Error('La respuesta del inventario no tiene el formato esperado.');
    return datos.data as T;
  }
  return cuerpo as T;
}

const conflictos: Record<string, string> = {
  SALDO_DESACTUALIZADO: 'Cambió el saldo. Revisa el recuento frente al saldo vigente y vuelve a confirmar.',
  STOCK_FISICO_INSUFICIENTE: 'El saldo físico ya no cubre esta baja. Consulta las existencias antes de continuar.',
  UNIDAD_BASE_EN_USO: 'La unidad está vinculada a existencias, a un mínimo o a una receta. Conserva la unidad vigente.',
  CADUCIDAD_DESACTUALIZADA: 'Otro administrador cambió la caducidad. Revisa la fecha vigente antes de confirmar de nuevo.',
  CADUCIDAD_LOTE_INCOMPATIBLE: 'La fecha no coincide con la caducidad del lote. Revisa el lote y, si procede, rectifica su fecha desde el inventario.',
  CLAVE_IDEMPOTENCIA_REUTILIZADA: 'Ya existe una recepción con esta clave y datos distintos. Revisa el historial antes de registrar otra recepción.',
};

/** En recepciones exige la cuenta y clave originales; ante 5xx, desconexión o respuesta incompatible se consulta el historial antes de reintentar. */
export async function escribirInventario(
  ruta: string, method: 'POST' | 'PUT' | 'PATCH', datos: object, recepcion?: { clave: string; cuenta: string },
): Promise<ResultadoFormulario> {
  const session = await auth();
  if (!session) return { ok: false, estado: 401, mensaje: 'Vuelve a iniciar sesión para continuar.' };
  if (session.user.role !== 'admin') return { ok: false, estado: 403, mensaje: 'Esta operación requiere permisos de administrador.' };
  if (recepcion && session.user.id !== recepcion.cuenta) {
    return { ok: false, estado: 403, mensaje: 'Recupera la sesión de la cuenta que inició esta recepción.' };
  }

  let respuesta: Response;
  try {
    respuesta = await requestLaravelWithAuth(ruta, {
      method,
      body: JSON.stringify(datos),
      headers: recepcion ? { 'Idempotency-Key': recepcion.clave } : undefined,
    });
  } catch {
    return { ok: false, incierto: true, mensaje: 'No se recibió confirmación. Comprueba el estado antes de iniciar otra operación.' };
  }

  if (respuesta.ok) {
    const cuerpo: unknown = await respuesta.json().catch(() => null);
    const resultado = recepcion
      ? leerDatosV2(cuerpo, recepcionV2)
      : leerDatosV2(cuerpo, z.object({ operacion_id: z.number().int().positive().nullable().optional() }).passthrough());
    if (!resultado) return { ok: false, incierto: true, mensaje: 'La respuesta no pudo verificarse. Comprueba el historial antes de repetir la operación.' };
    return {
    ok: true,
    operacionId: resultado.operacion_id,
    mensaje: respuesta.headers.get('Idempotency-Replayed') === 'true'
      ? 'Recepción confirmada. La operación ya estaba registrada.' : 'Operación guardada.',
    };
  }

  const estado = respuesta.status;
  const cuerpo = estado === 409 || estado === 422 ? leerErrorV2(await respuesta.json().catch(() => null)) : undefined;
  const codigo = cuerpo?.code;
  const errorId = respuesta.headers.get('X-Error-Id');
  const referencia = errorId && /^[a-zA-Z0-9-]+$/.test(errorId) ? ` Referencia ${errorId}.` : '';
  const mensajes: Record<number, string> = {
    401: 'Vuelve a iniciar sesión para continuar.',
    403: 'No tienes permiso para realizar esta operación.',
    404: 'El recurso ya no está disponible.',
    409: codigo && Object.hasOwn(conflictos, codigo) ? conflictos[codigo] : 'El estado cambió. Revisa los datos actuales.',
    422: 'Revisa los campos indicados.',
  };
  return {
    ok: false, estado, codigo, errores: cuerpo?.errors, incierto: estado >= 500,
    saldo: codigo === 'SALDO_DESACTUALIZADO' && typeof cuerpo?.saldo_version === 'number' && typeof cuerpo.stock_fisico === 'string'
      ? { version: cuerpo.saldo_version, fisico: cuerpo.stock_fisico } : undefined,
    mensaje: mensajes[estado] ?? `No se pudo confirmar la operación.${referencia}`,
    caducidad: codigo === 'CADUCIDAD_DESACTUALIZADA' && typeof cuerpo?.caducidad_version === 'number'
      ? { fecha: cuerpo.caduca_el ?? null, version: cuerpo.caducidad_version } : undefined,
  };
}
