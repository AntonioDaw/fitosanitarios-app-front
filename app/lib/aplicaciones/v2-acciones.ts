'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { requestLaravelWithAuth } from '../laravel-auth';
import { altaTratamiento, aplicacion, descripcion, editarReceta, huella, observacion, vigenciaAplicacion } from './v2-esquemas';
import type { AplicacionV2, Elegibilidad, Previsualizacion, ReferenciaReceta, Respuesta, TratamientoV2 } from './v2-tipos';
import type { Pagina, ProductoCatalogo } from '../inventario/v2-types';

const base = '/api/v2';
const erroresLaravel = z.object({
  code: z.string().optional(), errors: z.record(z.array(z.string())).optional(),
  versiones_validas: z.array(z.object({ id: z.number(), numero: z.number(), vigente_desde: z.string() })).optional(),
});
const mensajes: Record<string, string> = {
  RECETA_AMBIGUA: 'Indica la hora de realización o elige una de las recetas válidas.',
  PREVISUALIZACION_DESACTUALIZADA: 'La receta, la selección o el territorio cambiaron. Revisa otra previsualización.',
};

async function ejecutar<T>(ruta: string, init?: RequestInit, admin = false, paginado = false): Promise<Respuesta<T>> {
  const sesion = await auth();
  if (!sesion) return { ok: false, estado: 401, mensaje: 'Vuelve a iniciar sesión para continuar.' };
  if (admin && sesion.user.role !== 'admin') return { ok: false, estado: 403, mensaje: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth(ruta, init);
    if (response.ok) {
      const json = await response.json();
      return { ok: true, mensaje: 'Operación confirmada.', datos: (paginado ? json : json.data) as T };
    }
    const estado = response.status;
    const validacion = estado === 409 || estado === 422 ? erroresLaravel.safeParse(await response.json().catch(() => null)) : null;
    const errores = validacion?.success ? validacion.data : undefined;
    const mensaje = estado === 409
      ? (errores?.code && Object.hasOwn(mensajes, errores.code) ? mensajes[errores.code] : 'El estado cambió. Recarga los datos antes de volver a intentarlo.')
      : ({ 401: 'Vuelve a iniciar sesión para continuar.', 403: 'No tienes permiso para esta operación.',
        404: 'El recurso ya no está disponible.', 422: 'Revisa los campos indicados.' } as Record<number, string>)[estado];
    return { ok: false, estado, codigo: errores?.code, errores: errores?.errors, versiones: errores?.versiones_validas,
      mensaje: mensaje ?? 'El servidor no pudo completar la operación.', incierto: estado >= 500 };
  } catch {
    return { ok: false, incierto: true, mensaje: 'No se pudo confirmar la operación. Comprueba la conexión.' };
  }
}

function validar<T>(esquema: z.ZodType<T, z.ZodTypeDef, unknown>, input: unknown) {
  const parsed = esquema.safeParse(input);
  if (parsed.success) return { datos: parsed.data } as const;
  const errores: Record<string, string[]> = {};
  for (const problema of parsed.error.issues) {
    const ruta = problema.path.join('.') || 'formulario';
    (errores[ruta] ??= []).push(problema.message);
  }
  return { fallo: { ok: false, estado: 422, mensaje: 'Revisa los campos indicados.', errores } } as const;
}

async function enviar<T>(ruta: string, method: 'POST' | 'PATCH' | 'PUT', datos: object, admin: boolean, revalidar?: 'tratamientos' | 'aplicaciones') {
  const resultado = await ejecutar<T>(ruta, { method, body: JSON.stringify(datos) }, admin);
  if (resultado.ok && revalidar) {
    revalidatePath(`/dashboard/${revalidar}`, 'layout');
    if (revalidar === 'aplicaciones') revalidatePath('/dashboard/inventario', 'layout');
  }
  return resultado;
}

export async function buscarTratamientosV2(search: string, page: number) {
  const params = new URLSearchParams({ search: search.slice(0, 255), page: String(page) });
  return ejecutar<Pagina<TratamientoV2>>(`${base}/tratamientos?${params}`, undefined, false, true);
}

export async function buscarProductosReceta(search: string, page: number) {
  const params = new URLSearchParams({ search: search.slice(0, 255), page: String(page) });
  const result = await ejecutar<Pagina<ProductoCatalogo>>(`/api/productos?${params}`, undefined, true, true);
  return { ...result, datos: result.datos && { ...result.datos, data: result.datos.data
    .filter((item) => item.estado && item.unidad_base)
    .map(({ id, nombre, unidad_base }) => ({ id, nombre, unidad_base })) } };
}

export async function buscarCultivosReceta(tipo: number) {
  if (!z.number().int().positive().safe().safeParse(tipo).success) return { ok: false, mensaje: 'Selecciona un tipo.' };
  return ejecutar<{ id: number; nombre: string }[]>(`/api/tipos/${tipo}/cultivos`, undefined, true);
}

export async function consultarElegibilidad(input: unknown, search: string, page: number): Promise<Respuesta<Elegibilidad>> {
  const r = validar(vigenciaAplicacion, input);
  if (r.fallo) return r.fallo;
  const { tratamiento_id, ...vigencia } = r.datos;
  const query = new URLSearchParams({ search: search.slice(0, 255), page: String(page) });
  for (const [k,v] of Object.entries(vigencia)) if (v !== undefined) query.set(k, String(v));
  return ejecutar<Elegibilidad>(`${base}/tratamientos/${tratamiento_id}/parcelas-elegibles?${query}`, undefined, false, true);
}

export async function previsualizarAplicacion(input: unknown) {
  const r = validar(aplicacion, input);
  if (r.fallo) return r.fallo as Respuesta<Previsualizacion>;
  return enviar<Previsualizacion>(`${base}/aplicaciones/previsualizar`, 'POST', r.datos, false);
}

export async function registrarAplicacionV2(input: unknown, firma: string): Promise<Respuesta<AplicacionV2>> {
  const r = validar(aplicacion, input);
  if (r.fallo) return r.fallo;
  if (!huella.safeParse(firma).success) return { ok: false, mensaje: 'Previsualiza la aplicación antes de confirmar.' };
  return enviar<AplicacionV2>(`${base}/aplicaciones`, 'POST', { ...r.datos, huella_previsualizacion: firma }, false, 'aplicaciones');
}

export async function crearTratamientoV2(input: unknown): Promise<Respuesta<TratamientoV2>> {
  const r = validar(altaTratamiento, input);
  return r.fallo ?? enviar<TratamientoV2>(`${base}/tratamientos`, 'POST', r.datos, true, 'tratamientos');
}
export async function publicarRecetaV2(id: number, input: unknown): Promise<Respuesta<ReferenciaReceta>> {
  const r = validar(editarReceta, input);
  return r.fallo ?? enviar<ReferenciaReceta>(`${base}/tratamientos/${id}/receta`, 'PUT', r.datos, true, 'tratamientos');
}
export async function leerTratamientoParaEditar(id: number): Promise<Respuesta<TratamientoV2>> {
  return ejecutar<TratamientoV2>(`${base}/tratamientos/${id}`, undefined, true);
}
export async function editarDescripcionV2(id: number, form: FormData) {
  const r = validar(z.object({ descripcion }), Object.fromEntries(form));
  return r.fallo ?? enviar(`${base}/tratamientos/${id}`, 'PATCH', r.datos, true, 'tratamientos');
}
export async function finalizarTratamientoV2(id: number) {
  return enviar(`${base}/tratamientos/${id}/finalizar`, 'POST', {}, true, 'tratamientos');
}
export async function rechazarAplicacionV2(id: number, form: FormData) {
  const r = validar(z.object({ motivo: observacion }), Object.fromEntries(form));
  return r.fallo ?? enviar(`${base}/aplicaciones/${id}/rechazar`, 'POST', r.datos, true, 'aplicaciones');
}
