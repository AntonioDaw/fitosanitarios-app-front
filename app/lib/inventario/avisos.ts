export type Incidencia = {
  id: number; producto_id: number; producto: string; severidad: 'aviso' | 'prioritaria';
  abierta_en: string; resuelta_en: string | null; evaluada_en: string | null;
  stock_utilizable: string | null; stock_proyectado: string | null; stock_minimo: string | null;
};
export type Aviso = {
  id: string; creada_en: string; leida_en: string | null; incidencia_id: number;
  producto_id: number; producto: string; severidad: Incidencia['severidad']; evento: 'apertura' | 'escalada';
};
export function fechaAviso(fecha: string | null): string {
  return fecha ? new Date(fecha).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) : '—';
}
