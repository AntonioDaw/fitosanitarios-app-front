'use server';

import { validId } from '../crud-responses';
import { altaProductoV2, editarDatosProducto } from '../inventario/v2-actions';
import { usuarioInventario } from '../inventario/v2-api';
import type { ResultadoFormulario } from '../inventario/v2-types';

export async function guardarFicha(id: number | null, formulario: FormData): Promise<ResultadoFormulario> {
  await usuarioInventario(true);
  if (id === null) return altaProductoV2(formulario);
  if (!validId(id)) return { ok: false, mensaje: 'Identificador de producto inválido.' };
  return editarDatosProducto(id, formulario);
}
