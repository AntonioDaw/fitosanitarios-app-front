import Link from 'next/link';
import { Eye } from 'lucide-react';
import type { Parcela } from '@/app/types';
import AccionTerritorio from './AccionTerritorio';

export default function DeskTable({ data, onDelete }: { data: Parcela[]; onDelete: () => void }) {
  if (data.length === 0) return <p role="status" className="p-8 text-center text-ink-muted">No hay parcelas para esta búsqueda y estado.</p>;

  return <div className="max-w-full overflow-x-auto">
    <table className="w-full min-w-[690px] border-collapse text-left text-sm">
      <thead className="bg-surface-muted text-xs uppercase tracking-wide text-ink-muted">
        <tr>
          <th scope="col" className="px-4 py-4 font-bold">Número de sectores</th>
          <th scope="col" className="px-4 py-4 font-bold">Nombre</th>
          <th scope="col" className="px-4 py-4 font-bold">Número de parcela</th>
          <th scope="col" className="px-4 py-4 font-bold">Estado</th>
          <th scope="col" className="px-4 py-4 text-right font-bold">Acciones</th>
        </tr>
      </thead>
      <tbody>{data.map((parcela) => <tr key={parcela.id} className="border-t border-outline-soft align-middle">
        <td className="px-4 py-3 tabular-nums">{parcela.n_sectores}</td>
        <td className="max-w-56 break-words px-4 py-3 font-bold">{parcela.nombre}</td>
        <td className="px-4 py-3"><span className="rounded-md border border-outline-soft bg-surface-muted px-2 py-1 font-mono text-xs">{parcela.numero_parcela}</span></td>
        <td className="px-4 py-3"><span className="visual-status" data-tone={parcela.activo ? 'success' : 'warning'}>{parcela.activo ? 'Activa' : 'Inactiva'}</span></td>
        <td className="px-4 py-3"><div className="flex items-center justify-end gap-2">
          <Link href={`/dashboard/parcelas/${parcela.id}/mostrar`} aria-label={`Ver ${parcela.nombre}`}
            className="visual-focus inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-brand-900 text-white hover:bg-brand-700"><Eye aria-hidden="true" size={18} /></Link>
          <AccionTerritorio tipo="parcelas" id={parcela.id} accion={parcela.activo ? 'desactivar' : 'reactivar'} onConfirmed={onDelete} visual />
        </div></td>
      </tr>)}</tbody>
    </table>
  </div>;
}
