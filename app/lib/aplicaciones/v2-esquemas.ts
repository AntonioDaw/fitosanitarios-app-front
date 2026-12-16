import { z } from 'zod';

const id = z.number().int().positive().safe();
export const decimalPositivo = z.string().trim().transform((valor) => valor.replace(',', '.'))
  .pipe(z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/, 'Introduce un decimal positivo con hasta 6 decimales.')
    .refine((valor) => /[1-9]/.test(valor), 'El valor debe ser mayor que cero.'));
export const observacion = z.string().trim().max(4000).transform((valor) => valor || null);
export const descripcion = z.string().trim().min(1, 'Introduce el nombre o descripción.').max(4000);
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
  modalidad: z.enum(['con_reintegro', 'sin_reintegro'], { errorMap: () => ({ message: 'Selecciona la modalidad de anulación.' }) }),
  motivo: z.string().trim().min(1, 'Indica el motivo de la anulación.').max(4000),
});
export const receta = z.object({
  productos: z.array(z.object({ producto_id: id, dosis_por_litro: decimalPositivo })).min(1, 'Selecciona un producto.').max(50)
    .refine((productos) => new Set(productos.map(({ producto_id }) => producto_id)).size === productos.length, 'Cada producto solo puede aparecer una vez.'),
  motivo: observacion,
});
export const altaTratamiento = receta.extend({
  tipo_id: id, descripcion, cultivos: z.array(id).min(1, 'Selecciona un cultivo.').max(100),
});
export const editarReceta = receta.extend({ version_esperada: id });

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
