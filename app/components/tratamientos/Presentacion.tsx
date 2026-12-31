import Link from 'next/link';
import { ArrowLeft, CircleCheck } from 'lucide-react';
import type { Receta, TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';

export const pagina = 'visual-system mx-auto w-full min-w-0 max-w-6xl space-y-4 sm:space-y-6 [overflow-wrap:anywhere] [&_:focus]:scroll-mt-36';
export const panel = 'visual-card min-w-0 space-y-4 p-4 sm:p-6';
export const etiqueta = 'grid min-w-0 gap-1.5 text-sm font-bold';
export const campo = 'visual-focus min-h-11 w-full min-w-0 rounded-lg border border-outline-soft bg-white px-3 py-2 text-base font-normal text-ink aria-invalid:border-danger-700';
const boton = 'visual-focus inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-bold disabled:opacity-50 [&_svg]:shrink-0';
export const primario = boton + ' w-full bg-brand-900 text-white hover:bg-brand-700 sm:w-fit';
export const secundario = boton + ' border border-outline-soft bg-surface-muted hover:border-brand-900';
export const accionesPagina = 'text-sm text-ink-muted [&_a]:font-bold [&_a]:text-brand-900 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-focus-ring';
export const titulo = 'visual-heading text-xl sm:text-2xl';
export const volver = <Link href="/dashboard/tratamientos" className="visual-focus mb-1 inline-flex items-center gap-1 text-sm font-bold text-brand-900">
  <ArrowLeft size={16} aria-hidden />Volver a tratamientos
</Link>;

export function fecha(instante: string) {
  return new Date(instante).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
}

export function Estado({ estado }: Pick<TratamientoV2, 'estado'>) {
  if (estado === 1) return <span className="visual-status" data-tone="success"><CircleCheck aria-hidden size={14} />Activo</span>;
  return <span className="visual-status">{estado === 2 ? 'Finalizado' : 'Pendiente'}</span>;
}

export function Cultivos({ cultivos }: Pick<TratamientoV2, 'cultivos'>) {
  return cultivos.map(({ nombre }) => nombre).join(', ') || 'Sin cultivos compatibles';
}

export function DatosReceta({ receta, borrador }: { receta: Receta; borrador?: Map<number, string> }) {
  return <div className="space-y-2 text-sm">
    <p className="text-ink-muted">Desde <time dateTime={receta.vigente_desde}>{fecha(receta.vigente_desde)}</time>
      {' · publicada '}<time dateTime={receta.creada_en}>{fecha(receta.creada_en)}</time> · responsable #{receta.actor_id}</p>
    {receta.motivo && <p className="whitespace-pre-wrap"><strong>Motivo</strong> · {receta.motivo}</p>}
    <ul className="space-y-2 border-t border-outline-soft pt-2">{receta.productos.map((item) =>
      <li key={item.producto_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-outline-soft/60 bg-surface-muted/70 px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 sm:before:size-2 sm:before:shrink-0 sm:before:rounded-full sm:before:bg-brand-900">{item.nombre}</span>
        <strong className="ml-auto min-w-0 font-mono text-xs text-brand-900 sm:text-sm">{item.dosis_por_litro} {item.unidad_dosis}</strong>
        {borrador && <span className="w-full border-t border-outline-soft pt-1 text-right text-ink-muted">
          {borrador.has(item.producto_id) ? `Borrador · ${borrador.get(item.producto_id)}` : 'Se quitará al publicar'}
        </span>}
      </li>)}</ul>
  </div>;
}
