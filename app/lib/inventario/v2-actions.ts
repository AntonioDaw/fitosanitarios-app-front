'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { z } from 'zod';
import { inventarioApi, escribirInventario, leerInventario, usuarioInventario } from './v2-api';
import { caducidadSchema, minimoSchema, productoAlta, productoDatos, recepcionSchema, unidadSchema } from './v2-schemas';
import { claveRecepcion } from './recepcion-borrador';
import type { Pagina, Proveedor, ResultadoFormulario } from './v2-types';

async function guardar(
  formulario: FormData, esquema: z.ZodType<object>, ruta: string, metodo: 'POST' | 'PATCH' | 'PUT',
  recepcion?: { clave: string; cuenta: string },
): Promise<ResultadoFormulario> {
  const entrada = esquema.safeParse(Object.fromEntries(formulario));
  if (!entrada.success) {
    const errores: Record<string, string[]> = {};
    for (const issue of entrada.error.issues) {
      const campo = String(issue.path[0] ?? 'formulario');
      (errores[campo] ??= []).push(issue.message);
    }
    return { ok: false, estado: 422, mensaje: 'Revisa los campos indicados.', errores };
  }
  const resultado = await escribirInventario(ruta, metodo, entrada.data, recepcion);
  if (resultado.ok) {
    revalidatePath('/dashboard/inventario', 'layout');
    revalidatePath('/dashboard/productos', 'layout');
  }
  return resultado;
}

export async function altaProductoV2(formulario: FormData) {
  const resultado = await guardar(formulario, productoAlta, `${inventarioApi}/productos`, 'POST');
  if (resultado.ok) redirect('/dashboard/productos');
  return resultado;
}

export async function editarDatosProducto(id: number, formulario: FormData) {
  return guardar(formulario, productoDatos, `/api/productos/${id}`, 'PUT');
}
export async function clasificarProducto(id: number, formulario: FormData) {
  return guardar(formulario, unidadSchema, `${inventarioApi}/productos/${id}/unidad-base`, 'PATCH');
}
export async function cambiarMinimo(id: number, formulario: FormData) {
  return guardar(formulario, minimoSchema, `${inventarioApi}/productos/${id}/stock-minimo`, 'PATCH');
}
export async function rectificarCaducidad(id: number, formulario: FormData) {
  return guardar(formulario, caducidadSchema, `${inventarioApi}/lotes/${id}/caducidad`, 'PATCH');
}
export async function registrarRecepcion(producto: number, cuenta: string, clave: string, formulario: FormData): Promise<ResultadoFormulario> {
  if (!claveRecepcion.safeParse(clave).success) return { ok: false, estado: 422, mensaje: 'La clave de recepción no es válida.' };
  formulario.set('producto_id', String(producto));
  return guardar(formulario, recepcionSchema, `${inventarioApi}/adquisiciones`, 'POST', { clave, cuenta });
}

export async function consultarProveedoresRecepcion(page: number) {
  await usuarioInventario(true);
  if (!Number.isSafeInteger(page) || page < 1) return null;
  const respuesta = await leerInventario<Pagina<Proveedor>>('/api/proveedores', new URLSearchParams({ page: String(page) }));
  return { ...respuesta, data: respuesta.data.filter(({ estado }) => estado === 'activo') };
}
