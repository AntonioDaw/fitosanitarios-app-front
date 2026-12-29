import Link from 'next/link';
import { Eye, Pencil } from 'lucide-react';
import type { Parcela } from '@/app/types';
import AccionTerritorio from './AccionTerritorio';

export default function MobileTable({ data, onDelete }: { data: Parcela[]; onDelete: () => void }) {
  if (data.length === 0) return <p role="status" className="p-6 text-center text-ink-muted">No hay parcelas para esta búsqueda y estado.</p>;

  return <ul className="space-y-3 bg-canvas p-3">
    {data.map((parcela) => <li key={parcela.id} className="visual-card min-w-0 space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="visual-heading min-w-0 flex-1 break-words text-base">{parcela.nombre}</h2>
        <span className="visual-status" data-tone={parcela.activo ? 'success' : 'warning'}>{parcela.activo ? 'Activa' : 'Inactiva'}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <span className="rounded-md border border-outline-soft bg-surface-muted px-2 py-1 font-mono text-xs">N.º {parcela.numero_parcela}</span>
        <span>{parcela.n_sectores} {parcela.n_sectores === 1 ? 'sector' : 'sectores'}</span>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-outline-soft pt-2">
        <Link href={`/dashboard/parcelas/${parcela.id}/mostrar`} aria-label={`Ver ${parcela.nombre}`}
          className="visual-focus inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-brand-900 text-white hover:bg-brand-700"><Eye aria-hidden="true" size={18} /></Link>
        <Link href={`/dashboard/parcelas/${parcela.id}/edit`} aria-label={`Editar ${parcela.nombre}`}
          className="visual-focus inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-outline-soft bg-surface-muted text-ink hover:border-brand-900"><Pencil aria-hidden="true" size={18} /></Link>
        <AccionTerritorio tipo="parcelas" id={parcela.id} accion={parcela.activo ? 'desactivar' : 'reactivar'} onConfirmed={onDelete} visual />
      </div>
    </li>)}
  </ul>;
}
