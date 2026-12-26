import { z } from 'zod';

const id = z.number().int().positive().safe();
const decimal = z.string().regex(/^-?\d+\.\d{2,6}$/);
const importe = z.object({ moneda: z.string(), coste: z.string() });
const asignacion = z.object({
  consumo_id: id, parcela_id: id, producto_id: id, lote_id: id, partida_id: id,
  adquisicion_id: id.nullable(), cantidad: decimal, moneda: z.string(), coste: z.string(),
});
const faltante = z.object({
  consumo_id: id, parcela_id: id, producto_id: id, lote_id: id.nullable(),
  requerida: decimal, utilizable: decimal, faltante: decimal,
});
const variedadSector = z.object({ sector_id: id, cultivo_id: id.nullable(), nombre: z.string().nullable() })
  .refine(({ cultivo_id, nombre }) => (cultivo_id === null) === (nombre === null));
const parcelaConVariedades = z.object({
  parcela_id: id, sectores_ids: z.array(id), variedades_por_sector: z.array(variedadSector),
}).passthrough().refine(({ sectores_ids, variedades_por_sector }) =>
  sectores_ids.length === variedades_por_sector.length &&
  new Set(sectores_ids).size === sectores_ids.length &&
  sectores_ids.every((sector) => variedades_por_sector.some((variedad) => variedad.sector_id === sector)),
{ message: 'La copia de variedades no corresponde a los sectores.' });

export const previsualizacionVariedadesV2 = z.object({
  huella_previsualizacion: z.string().regex(/^[a-f0-9]{64}$/),
  parcelas: z.array(parcelaConVariedades).min(1),
}).passthrough();

export const paginaV2 = <T extends z.ZodTypeAny>(item: T) => z.object({
  data: z.array(item),
  pagination: z.object({ current_page: id, last_page: id, total: z.number().int().nonnegative() }),
}).passthrough();

export const saldoV2 = z.object({
  id, unidad_base: z.enum(['l', 'kg']), stock_fisico: decimal,
  stock_actual_utilizable: decimal,
}).passthrough();

export const stockProductoV2 = saldoV2.extend({
  nombre: z.string(), consumo_pendiente: decimal, stock_tras_aprobacion: decimal,
  stock_minimo: decimal.nullable(), bajo_minimo_actual: z.boolean(),
  estado_inventario: z.enum(['deficit_proyectado', 'bajo_minimo_actual', 'bajo_minimo_proyectado', 'ok', 'sin_minimo']),
});

export const loteV2 = saldoV2.extend({
  numero_lote: z.string(), caducado: z.boolean(), caducidad: z.string().nullable(),
  saldo_version: z.number().int().nonnegative().optional(),
  caducidad_version: z.number().int().nonnegative().optional(),
});

export const propuestaV2 = z.object({
  propuesta_id: z.string().regex(/^[a-f0-9]{64}$/), asignaciones: z.array(asignacion),
  faltantes: z.array(faltante), coste_estimado: z.array(importe),
}).passthrough();

export const propuestaManualV2 = propuestaV2.extend({
  valoracion_id: z.string().regex(/^[a-f0-9]{64}$/),
  costes: z.object({
    total: z.array(importe),
    por_producto: z.array(z.object({ producto_id: id, importes: z.array(importe) })),
    por_parcela: z.array(z.object({ parcela_id: id, importes: z.array(importe) })),
  }),
});

export const aplicacionCriticaV2 = z.object({
  id, estado: z.enum(['pendiente', 'aprobada', 'rechazada', 'anulada']),
  parcelas: z.array(z.object({ parcela_id: id, sectores_ids: z.array(id),
    consumos: z.array(z.object({ producto_id: id, cantidad: decimal }).passthrough()),
    variedades_por_sector: z.array(variedadSector),
  }).passthrough().refine(({ sectores_ids, variedades_por_sector }) =>
    sectores_ids.length === variedades_por_sector.length && sectores_ids.every((sector) =>
      variedades_por_sector.some((variedad) => variedad.sector_id === sector)))),
  productos: z.array(z.object({ producto_id: id, cantidad_total: decimal }).passthrough()),
}).passthrough();
export const aprobacionV2 = aplicacionCriticaV2.refine(({ estado }) => estado === 'aprobada');
export const anulacionV2 = aplicacionCriticaV2.refine(({ estado }) => estado === 'anulada');

export const recepcionV2 = z.object({ operacion_id: id, id, lote_id: id, partida_id: id, movimiento_id: id }).passthrough();

const errorV2 = z.object({
  code: z.string().optional(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
  versiones_validas: z.array(z.object({ id, numero: id, vigente_desde: z.string() })).optional(),
  faltantes: z.array(faltante).optional(),
  saldo_version: z.number().int().nonnegative().optional(), stock_fisico: decimal.optional(),
  caducidad_version: z.number().int().nonnegative().optional(), caduca_el: z.string().nullable().optional(),
});

/** Los detalles de error son datos externos; se exponen solo si el contrato coincide. */
export function leerErrorV2(cuerpo: unknown) {
  const parsed = errorV2.safeParse(cuerpo);
  return parsed.success ? parsed.data : undefined;
}

/** Valida el sobre común antes de entregar datos a una pantalla o acción. */
export function leerDatosV2<T>(cuerpo: unknown, esquema: z.ZodType<T>): T | undefined {
  const sobre = z.object({ data: z.unknown() }).safeParse(cuerpo);
  if (!sobre.success) return undefined;
  const parsed = esquema.safeParse(sobre.data.data);
  return parsed.success ? parsed.data : undefined;
}
