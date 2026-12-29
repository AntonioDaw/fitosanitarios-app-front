'use server';

import { z } from 'zod';
import { validId } from '../crud-responses';
import { altaProductoV2, editarDatosProducto } from '../inventario/v2-actions';
import { usuarioInventario } from '../inventario/v2-api';
import { unidadBase } from '../inventario/v2-schemas';
import type { ResultadoFormulario } from '../inventario/v2-types';
import { requestLaravelWithAuth } from '../laravel-auth';

function errorCampo(campo: string, mensaje: string): ResultadoFormulario {
  return { ok: false, estado: 422, mensaje: 'Revisa los campos indicados.', errores: { [campo]: [mensaje] } };
}

/** El PUT de metadatos no valida la unidad. Se consulta la ficha vigente sin confiar en el selector del navegador. */
export async function guardarFicha(id: number | null, formulario: FormData): Promise<ResultadoFormulario> {
  await usuarioInventario(true);
  const datos = Object.fromEntries(formulario);
  // La columna uso es VARCHAR(255) aunque el validador de la API admite 1000.
  if (typeof datos.uso === 'string' && Array.from(datos.uso.trim()).length > 255) {
    return errorCampo('uso', 'El uso admite hasta 255 caracteres.');
  }
  if (id === null) return altaProductoV2(formulario);
  if (!validId(id)) return { ok: false, mensaje: 'Identificador de producto inválido.' };

  if (datos.presentacion) {
    const respuesta = await requestLaravelWithAuth(`/api/productos/${id}`).catch(() => null);
    const cuerpo: unknown = respuesta?.ok ? await respuesta.json().catch(() => null) : null;
    const ficha = z.object({ id: z.literal(id), unidad_base: unidadBase.nullable() }).safeParse(cuerpo);
    if (!ficha.success) {
      return { ok: false, mensaje: 'No se pudo comprobar la unidad del producto. No se enviaron los cambios.' };
    }
    const unidad = ficha.data.unidad_base;
    if (unidad && (datos.presentacion === 'liquido') !== (unidad === 'l')) {
      return errorCampo('presentacion', 'La presentación no coincide con la unidad guardada. Usa litros para líquidos y kilogramos para sólidos.');
    }
  }
  return editarDatosProducto(id, formulario);
}
