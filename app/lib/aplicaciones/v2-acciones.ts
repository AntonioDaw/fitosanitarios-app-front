'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { requestLaravelWithAuth } from '../laravel-auth';
import { altaTratamiento, anular, aplicacion, aprobar, coincideReceta, descripcion, editarReceta, huella, observacion, previsualizacionManual, recetaLeida, tratamientoLeido, vigenciaAplicacion } from './v2-esquemas';
import type { AplicacionV2, Elegibilidad, Previsualizacion, PropuestaFIFO, PropuestaManual, Receta, Respuesta, RevisionConsumo, TratamientoV2 } from './v2-tipos';
import type { Pagina, ProductoCatalogo } from '../inventario/v2-types';
import { anulacionV2, aplicacionCriticaV2, aprobacionV2, leerDatosV2, leerErrorV2, previsualizacionVariedadesV2, propuestaManualV2, propuestaV2 } from '../v2-response-contracts';
import { cargarLotesRevision } from './revision-lotes';

const base = '/api/v2';
const mensajes: Record<string, string> = {
  VERSION_RECETA_CAMBIADA: 'Otra sesión ha publicado una receta. Compara la versión vigente con tu borrador.',
  RECETA_AMBIGUA: 'Indica la hora de realización o elige una de las recetas válidas.',
  PREVISUALIZACION_DESACTUALIZADA: 'La receta, la selección o el territorio cambiaron. Revisa otra previsualización.',
  STOCK_INSUFICIENTE: 'Las existencias utilizables no cubren la selección. Actualiza la propuesta y revisa las cantidades.',
  PROPUESTA_DESACTUALIZADA: 'Cambió la disponibilidad. Consulta otra propuesta y vuelve a revisar la selección.',
  VALORACION_DESACTUALIZADA: 'La valoración revisada cambió. Consulta otra previsualización antes de aprobar.',
  INVENTARIO_OCUPADO: 'Otra operación está usando el inventario. Actualiza la propuesta antes de volver a confirmar.',
  ESTADO_APLICACION_INCOMPATIBLE: 'La aplicación ya cambió de estado. Comprueba el detalle actualizado.',
};

async function ejecutar<T>(ruta: string, init?: RequestInit, admin = false, paginado = false, esquema?: z.ZodType<T>): Promise<Respuesta<T>> {
  const sesion = await auth();
  if (!sesion) return { ok: false, estado: 401, mensaje: 'Vuelve a iniciar sesión para continuar.' };
  if (admin && sesion.user.role !== 'admin') return { ok: false, estado: 403, mensaje: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth(ruta, init);
    if (response.ok) {
      const json: unknown = await response.json();
      const datos = esquema
        ? (paginado ? esquema.safeParse(json) : esquema.safeParse(leerDatosV2(json, z.unknown())))
        : undefined;
      if (esquema && !datos?.success) {
        return { ok: false, incierto: Boolean(init?.method), mensaje: 'La respuesta no pudo verificarse. Consulta el estado antes de repetir la operación.' };
      }
      return { ok: true, mensaje: 'Operación confirmada.', datos: (esquema ? datos?.data : (paginado ? json : (json as { data: T }).data)) as T };
    }
    const estado = response.status;
    const errores = estado === 409 || estado === 422 ? leerErrorV2(await response.json().catch(() => null)) : undefined;
    const mensaje = estado === 409
      ? (errores?.code && Object.hasOwn(mensajes, errores.code) ? mensajes[errores.code] : 'El estado cambió. Recarga los datos antes de volver a intentarlo.')
      : ({ 401: 'Vuelve a iniciar sesión para continuar.', 403: 'No tienes permiso para esta operación.',
        404: 'El recurso ya no está disponible.', 422: 'Revisa los campos indicados.' } as Record<number, string>)[estado];
    return { ok: false, estado, codigo: errores?.code, errores: errores?.errors, versiones: errores?.versiones_validas, faltantes: errores?.faltantes,
      mensaje: mensaje ?? 'El servidor no pudo completar la operación.', incierto: estado >= 500 };
  } catch {
    return { ok: false, incierto: Boolean(init?.method), mensaje: init?.method
      ? 'No se pudo confirmar la operación. Comprueba la conexión y el estado antes de repetirla.'
      : 'No se pudo consultar la información. Comprueba la conexión.' };
  }
}

function validar<T extends z.ZodType>(esquema: T, input: unknown) {
  const parsed = esquema.safeParse(input);
  if (parsed.success) return { datos: parsed.data } as const;
  const errores: Record<string, string[]> = {};
  for (const problema of parsed.error.issues) {
    const ruta = problema.path.join('.') || 'formulario';
    (errores[ruta] ??= []).push(problema.message);
  }
  return { fallo: { ok: false, estado: 422, mensaje: 'Revisa los campos indicados.', errores } } as const;
}

async function enviar<T>(ruta: string, method: 'POST' | 'PATCH' | 'PUT', datos: object, admin: boolean, revalidar?: 'tratamientos' | 'aplicaciones', esquema?: z.ZodType<T>) {
  const resultado = await ejecutar<T>(ruta, { method, body: JSON.stringify(datos) }, admin, false, esquema);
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
    .flatMap(({ id, nombre, unidad_base, estado }) => estado && unidad_base ? [{ id, nombre, unidad_base }] : []) } };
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
  return enviar<Previsualizacion>(`${base}/aplicaciones/previsualizar`, 'POST', r.datos, false, undefined, previsualizacionVariedadesV2 as unknown as z.ZodType<Previsualizacion>);
}

export async function registrarAplicacionV2(input: unknown, firma: string): Promise<Respuesta<AplicacionV2>> {
  const r = validar(aplicacion, input);
  if (r.fallo) return r.fallo;
  if (!huella.safeParse(firma).success) return { ok: false, mensaje: 'Previsualiza la aplicación antes de confirmar.' };
  return enviar<AplicacionV2>(`${base}/aplicaciones`, 'POST', { ...r.datos, huella_previsualizacion: firma }, false, 'aplicaciones', aplicacionCriticaV2 as unknown as z.ZodType<AplicacionV2>);
}

const idTratamiento = z.number().int().positive().safe();
const identificadorInvalido = { ok: false, mensaje: 'Identificador de tratamiento inválido.' };

export async function crearTratamientoV2(input: unknown): Promise<Respuesta<TratamientoV2>> {
  const r = validar(altaTratamiento, input);
  if (r.fallo) return r.fallo;
  return enviar(`${base}/tratamientos`, 'POST', r.datos, true, 'tratamientos', tratamientoLeido.refine((t) =>
    t.estado === 1 && t.receta.numero === 1 && t.tipo_id === r.datos.tipo_id && t.descripcion === r.datos.descripcion &&
    t.cultivos.length === r.datos.cultivos.length && t.cultivos.every((c) => r.datos.cultivos.includes(c.id)) &&
    t.receta.motivo === r.datos.motivo && coincideReceta(r.datos, t.receta)));
}
export async function publicarRecetaV2(id: number, input: unknown): Promise<Respuesta<Receta>> {
  if (!idTratamiento.safeParse(id).success) return identificadorInvalido;
  const r = validar(editarReceta, input);
  if (r.fallo) return r.fallo;
  return enviar(`${base}/tratamientos/${id}/receta`, 'PUT', r.datos, true, 'tratamientos', recetaLeida.refine((v) =>
    coincideReceta(r.datos, v) && (v.id === r.datos.version_esperada || v.motivo === r.datos.motivo)));
}
export async function leerTratamientoParaEditar(id: number): Promise<Respuesta<TratamientoV2>> {
  if (!idTratamiento.safeParse(id).success) return identificadorInvalido;
  return ejecutar(`${base}/tratamientos/${id}`, undefined, true, false, tratamientoLeido.refine((t) => t.id === id));
}
export async function editarDescripcionV2(id: number, form: FormData): Promise<Respuesta<TratamientoV2>> {
  if (!idTratamiento.safeParse(id).success) return identificadorInvalido;
  const r = validar(z.object({ descripcion }), Object.fromEntries(form));
  if (r.fallo) return r.fallo;
  return enviar(`${base}/tratamientos/${id}`, 'PATCH', r.datos, true, 'tratamientos',
    tratamientoLeido.refine((t) => t.id === id && t.descripcion === r.datos.descripcion));
}
export async function finalizarTratamientoV2(id: number): Promise<Respuesta<TratamientoV2>> {
  if (!idTratamiento.safeParse(id).success) return identificadorInvalido;
  return enviar(`${base}/tratamientos/${id}/finalizar`, 'POST', {}, true, 'tratamientos',
    tratamientoLeido.refine((t) => t.id === id && t.estado === 2 && !!t.finalizado_en));
}
export async function rechazarAplicacionV2(id: number, form: FormData) {
  const r = validar(z.object({ motivo: observacion }), Object.fromEntries(form));
  return r.fallo ?? enviar(`${base}/aplicaciones/${id}/rechazar`, 'POST', r.datos, true, 'aplicaciones');
}

const idAplicacion = z.number().int().safe().positive();

/** Reúne propuesta FIFO y todos los lotes utilizables de hasta 50 productos para revisión manual. Si una página falla, no devuelve una selección parcial. */
export async function consultarRevision(id: number, productos: number[]): Promise<Respuesta<RevisionConsumo>> {
  if (!idAplicacion.safeParse(id).success || !z.array(idAplicacion).max(50).safeParse(productos).success) {
    return { ok: false, estado: 422, mensaje: 'La aplicación o su selección de productos no es válida.' };
  }
  const { datos: propuesta, ...estado } = await ejecutar<PropuestaFIFO>(`${base}/aplicaciones/${id}/propuesta-consumo`, undefined, true, false, propuestaV2 as z.ZodType<PropuestaFIFO>);
  if (!propuesta) return estado;

  const ids = [...new Set(productos)];
  try {
    const lotes = await cargarLotesRevision(ids, requestLaravelWithAuth);
    return { ...estado, datos: { propuesta, lotes } };
  } catch {
    return { ok: false, mensaje: 'No se pudieron consultar los lotes utilizables. Vuelve a cargar la propuesta.' };
  }
}

export async function consultarEstadoAplicacion(id: number): Promise<Respuesta<AplicacionV2>> {
  if (!idAplicacion.safeParse(id).success) return { ok: false, estado: 422, mensaje: 'Identificador de aplicación inválido.' };
  return ejecutar<AplicacionV2>(`${base}/aplicaciones/${id}`, undefined, true, false, aplicacionCriticaV2 as unknown as z.ZodType<AplicacionV2>);
}

/** Confirma una aprobación solo si Laravel devuelve estado y consumos válidos; un éxito HTTP incompatible queda incierto. */
export async function aprobarAplicacionV2(id: number, input: unknown): Promise<Respuesta<AplicacionV2>> {
  if (!idAplicacion.safeParse(id).success) return { ok: false, estado: 422, mensaje: 'Identificador de aplicación inválido.' };
  const r = validar(aprobar, input);
  return r.fallo ?? enviar<AplicacionV2>(`${base}/aplicaciones/${id}/aprobar`, 'POST', r.datos, true, 'aplicaciones', aprobacionV2 as unknown as z.ZodType<AplicacionV2>);
}

/** Solicita una valoración manual verificable; la previsualización no invalida las consultas de inventario. */
export async function previsualizarAsignacionesV2(id: number, input: unknown): Promise<Respuesta<PropuestaManual>> {
  if (!idAplicacion.safeParse(id).success) return { ok: false, estado: 422, mensaje: 'Identificador de aplicación inválido.' };
  const r = validar(previsualizacionManual, input);
  return r.fallo ?? enviar<PropuestaManual>(`${base}/aplicaciones/${id}/previsualizar-asignaciones`, 'POST', r.datos, true, undefined, propuestaManualV2 as z.ZodType<PropuestaManual>);
}

/** Confirma la anulación únicamente tras verificar la respuesta y revalida sus consultas relacionadas. */
export async function anularAplicacionV2(id: number, input: unknown): Promise<Respuesta<AplicacionV2>> {
  if (!idAplicacion.safeParse(id).success) return { ok: false, estado: 422, mensaje: 'Identificador de aplicación inválido.' };
  const r = validar(anular, input);
  return r.fallo ?? enviar<AplicacionV2>(`${base}/aplicaciones/${id}/anular`, 'POST', r.datos, true, 'aplicaciones', anulacionV2 as unknown as z.ZodType<AplicacionV2>);
}
