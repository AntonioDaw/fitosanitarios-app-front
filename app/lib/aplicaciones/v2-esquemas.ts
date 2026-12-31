import { z } from 'zod';

const id = z.number().int().positive().safe();
export const decimalPositivo = z.string().trim().transform((valor) => valor.replace(',', '.'))
  .pipe(z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/, 'Introduce un decimal positivo con hasta 6 decimales.')
    .refine((valor) => /[1-9]/.test(valor), 'El valor debe ser mayor que cero.'));
export const observacion = z.string().trim().max(4000).transform((valor) => valor || null);
const textoTratamiento = z.string().trim().refine((texto) => Array.from(texto).length <= 4000, 'Se admiten hasta 4000 caracteres.');
export const descripcion = textoTratamiento.refine(Boolean, 'Introduce el nombre o descripción.');
export const vigenciaAplicacion = z.object({
  tratamiento_id: id,
  fecha_realizacion: z.string().date(),
  realizada_en: z.string().datetime({ offset: true }).optional(),
  version_id: id.optional(),
});
const parcelaAplicada = z.object({
  parcela_id: id,
  cobertura: z.enum(['completa', 'parcial']),
  sectores_ids: z.array(id).min(1, 'Selecciona al menos un sector.').max(250),
  litros_agua: decimalPositivo,
});
export const aplicacion = vigenciaAplicacion.extend({
  parcelas: z.array(parcelaAplicada).min(1, 'Selecciona al menos una parcela.').max(50),
  observaciones: observacion,
}).superRefine(({ parcelas }, ctx) => {
  const ids = parcelas.flatMap((parcela) => parcela.sectores_ids);
  if (new Set(parcelas.map(({parcela_id}) => parcela_id)).size !== parcelas.length ||
      new Set(ids).size !== ids.length || ids.length > 250) {
    ctx.addIssue({ code: 'custom', path: ['parcelas'], message: 'Selecciona parcelas y sectores sin duplicados y un máximo de 250 sectores.' });
  }
});
export const huella = z.string().regex(/^[a-f0-9]{64}$/);
export const aprobar = z.discriminatedUnion('modo', [
  z.object({ modo: z.literal('fifo'), propuesta_id: huella }),
  z.object({ modo: z.literal('manual'), propuesta_id: huella, valoracion_id: huella, asignaciones: z.array(z.object({
    consumo_id: id, lote_id: id, cantidad: decimalPositivo,
  })).min(1).max(2000) }),
]);
export const previsualizacionManual = aprobar.options[1].omit({ propuesta_id: true, valoracion_id: true });
export const anular = z.object({
  modalidad: z.enum(['con_reintegro', 'sin_reintegro'], { error: 'Selecciona la modalidad de anulación.' }),
  motivo: z.string().trim().min(1, 'Indica el motivo de la anulación.').max(4000),
});
export const receta = z.object({
  productos: z.array(z.object({
    producto_id: id, dosis_por_litro: decimalPositivo, unidad_dosis: z.enum(['ml/L', 'g/L']).optional(),
  })).min(1, 'Selecciona un producto.').max(50, 'El máximo es de 50 productos.')
    .refine((productos) => new Set(productos.map(({ producto_id }) => producto_id)).size === productos.length, 'Cada producto solo puede aparecer una vez.'),
  motivo: textoTratamiento.transform((texto) => texto || null),
});
export const altaTratamiento = receta.extend({
  tipo_id: id, descripcion, cultivos: z.array(id).min(1, 'Selecciona un cultivo.').max(100, 'El máximo es de 100 cultivos.')
    .refine((ids) => new Set(ids).size === ids.length, 'Selecciona cultivos sin repetir.'),
});
export const editarReceta = receta.extend({ version_esperada: id });

const instante = z.iso.datetime();
export const recetaLeida = z.object({
  id, numero: id, vigente_desde: instante, creada_en: instante, actor_id: id, motivo: z.string().nullable(),
  productos: z.array(z.object({
    producto_id: id, nombre: z.string(), unidad_base: z.enum(['l', 'kg']), unidad_dosis: z.enum(['ml/L', 'g/L']),
    dosis_por_litro: z.string().regex(/^(?:0|[1-9]\d{0,11})\.\d{6}$/).refine((valor) => valor !== '0.000000'),
  }).refine((p) => p.unidad_dosis === (p.unidad_base === 'l' ? 'ml/L' : 'g/L'))).min(1).max(50)
    .refine((filas) => new Set(filas.map((p) => p.producto_id)).size === filas.length),
});
export const tratamientoLeido = z.object({
  id, tipo_id: id, descripcion: z.string().nullable().transform((texto) => texto ?? ''),
  estado: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  finalizado_en: instante.nullable(), cultivos: z.array(z.object({ id, nombre: z.string() })), receta: recetaLeida,
});
export function paginaTratamientos<T extends z.ZodType>(esquema: T) {
  return z.object({ data: z.array(esquema), pagination: z.object({ current_page: id, last_page: id, total: z.number().int().nonnegative() }) });
}

/** Compara por ID y escala decimal, sin convertir la dosis a coma flotante. */
export function coincideReceta(datos: z.output<typeof receta>, respuesta: z.output<typeof recetaLeida>) {
  return datos.productos.length === respuesta.productos.length && datos.productos.every((entrada) => {
    const linea = respuesta.productos.find((p) => p.producto_id === entrada.producto_id);
    const [entero, fraccion = ''] = entrada.dosis_por_litro.split('.');
    return linea?.dosis_por_litro === entero + '.' + fraccion.padEnd(6, '0')
      && (!entrada.unidad_dosis || entrada.unidad_dosis === linea.unidad_dosis);
  });
}

export function fechaMadrid(instante = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(instante);
}

/** Devuelve los instantes reales de una hora civil, incluida la hora repetida de octubre. */
export function instantesMadrid(fecha: string, hora: string): string[] {
  if (!fecha || !hora) return [];
  const horaExacta = hora.length === 5 ? `${hora}:00` : hora;
  const formato = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  return ['+01:00', '+02:00'].map((desplazamiento) => `${fecha}T${horaExacta}${desplazamiento}`)
    .filter((instante) => {
      const dato = new Date(instante);
      return !Number.isNaN(dato.getTime()) && formato.format(dato).replace(' ', 'T') === `${fecha}T${horaExacta}`;
    });
}
