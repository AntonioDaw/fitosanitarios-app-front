import type { Pagina, ResultadoFormulario } from '../inventario/v2-types';
import type { UnidadBase } from '../inventario/v2-schemas';

export type ReferenciaReceta = { id: number; numero: number; vigente_desde: string };
export type ProductoReceta = {
  producto_id: number; nombre: string; unidad_base: UnidadBase; unidad_dosis: 'ml/L' | 'g/L'; dosis_por_litro: string;
};
export type Receta = ReferenciaReceta & { creada_en: string; actor_id: number; motivo: string | null; productos: ProductoReceta[] };
export type TratamientoV2 = {
  id: number; tipo_id: number; descripcion: string; estado: number; finalizado_en: string | null;
  cultivos: { id: number; nombre: string }[]; receta: Receta;
};
export type SectorElegible = { id: number; numero_sector: number; compatible: boolean; plantado: boolean };
export type ParcelaElegible = {
  id: number; nombre: string; numero_parcela: number; cobertura_completa: boolean; sectores: SectorElegible[];
};
export type Elegibilidad = Pagina<ParcelaElegible> & { version: ReferenciaReceta };
export type ParcelaAplicada = {
  parcela_id: number; cobertura: 'completa' | 'parcial'; litros_agua: string; sectores_ids: number[];
  consumos: { producto_id: number; cantidad: string; consumo_id?: number }[];
  variedades_por_sector: { sector_id: number; cultivo_id: number | null; nombre: string | null }[];
};
type Resumen = {
  tratamiento_id: number; version_id: number; fecha_realizacion: string; realizada_en: string | null;
  observaciones: string | null; litros_totales: string; parcelas: ParcelaAplicada[];
  productos: (Omit<ProductoReceta, 'unidad_dosis'> & { cantidad_total: string; unidad_dosis?: ProductoReceta['unidad_dosis'] })[];
};
export type Previsualizacion = Resumen & { version: ReferenciaReceta; huella_previsualizacion: string };
export type AplicacionV2 = Resumen & {
  id: number; autor_id: number; registrada_en: string; estado: 'pendiente' | 'aprobada' | 'rechazada' | 'anulada';
  motivo_rechazo: string | null; rechazada_en: string | null; rechazada_por: number | null;
  aprobada_en: string | null; aprobada_por: number | null;
  anulada_en: string | null; anulada_por: number | null;
  modalidad_anulacion: 'con_reintegro' | 'sin_reintegro' | null; motivo_anulacion: string | null;
  asignaciones?: (AsignacionFIFO & { movimiento_id: number })[];
  costes?: {
    total: Importe[];
    por_producto: { producto_id: number; importes: Importe[] }[];
    por_parcela: { parcela_id: number; importes: Importe[] }[];
  };
};
export type Importe = { moneda: string; coste: string };
export type AsignacionManual = { consumo_id: number; lote_id: number; cantidad: string };
export type AsignacionFIFO = AsignacionManual & Importe & {
  parcela_id: number; producto_id: number; partida_id: number; adquisicion_id: number | null;
};
export type FaltanteFIFO = {
  consumo_id: number; parcela_id: number; producto_id: number; lote_id: number | null;
  requerida: string; utilizable: string; faltante: string;
};
export type LoteRevision = { id: number; producto_id: number; numero_lote: string; caducidad: string | null; stock_actual_utilizable: string };
export type PropuestaFIFO = { propuesta_id: string; asignaciones: AsignacionFIFO[]; faltantes: FaltanteFIFO[]; coste_estimado: Importe[] };
export type PropuestaManual = PropuestaFIFO & { valoracion_id: string; costes: NonNullable<AplicacionV2['costes']> };
export type RevisionConsumo = { propuesta: PropuestaFIFO; lotes: LoteRevision[] };
export type Respuesta<T> = ResultadoFormulario & { datos?: T; versiones?: ReferenciaReceta[]; faltantes?: FaltanteFIFO[] };
export const estadosAplicacion = {
  pendiente: 'Pendiente', aprobada: 'Aprobada', rechazada: 'Rechazada', anulada: 'Anulada',
};

/** Solo utiliza la copia histórica; un nombre ausente no se infiere del cultivo vigente. */
export function nombreVariedadRegistrada(nombre: string | null): string {
  return nombre ?? 'Variedad no registrada';
}
