'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import type { Cultivo } from '@/app/types';
import CultivoEmblem from '@/app/components/CultivoEmblem';
import DeleteButton from '@/app/components/DeleteButton';

type Props = { data: Cultivo[]; page: number; totalPages: number; onPageChange: (page: number) => void; onDelete: () => void };

function Actions({ cultivo, onDelete }: { cultivo: Cultivo; onDelete: () => void }) {
  return <div className="flex flex-wrap items-center gap-2">
    {!cultivo.esta_plantado && <Link href={`/dashboard/cultivos/${cultivo.id}/edit`} aria-label={`Editar ${cultivo.nombre}`}
      className="visual-focus inline-flex min-h-10 items-center gap-2 rounded-lg border border-outline-soft bg-white px-3 text-sm font-bold text-brand-900 hover:border-brand-900">
      <Pencil aria-hidden="true" size={16} />Editar
    </Link>}
    <DeleteButton id={cultivo.id} tipo="Cultivo" onDeleted={onDelete}
      className="visual-focus min-h-10 rounded-lg border border-danger-700 bg-white px-3 text-sm font-bold text-danger-700 hover:bg-danger-100" />
  </div>;
}

export default function PaginatedTable({ data, page, totalPages, onPageChange, onDelete }: Props) {
  return <section aria-label="Listado de cultivos" className="visual-card min-w-0 overflow-hidden">
    {data.length === 0 ? <p role="status" className="p-8 text-center text-ink-muted">No hay cultivos para esta búsqueda.</p> : <>
      <div className="hidden md:block"><table className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface-muted text-xs uppercase tracking-wide text-ink-muted"><tr>
          <th scope="col" className="px-4 py-4 font-bold">Variedad</th><th scope="col" className="px-4 py-4 font-bold">Tipo de cultivo</th>
          <th scope="col" className="px-4 py-4 font-bold">Plantación</th><th scope="col" className="px-4 py-4 font-bold">Acciones</th>
        </tr></thead>
        <tbody>{data.map((cultivo) => <tr key={cultivo.id} className="border-t border-outline-soft align-middle">
          <td className="max-w-64 break-words px-4 py-3"><span className="flex items-center gap-3 font-bold"><CultivoEmblem src={cultivo.icono_url} name={cultivo.tipo} />{cultivo.nombre}</span></td>
          <td className="max-w-48 break-words px-4 py-3">{cultivo.tipo}</td>
          <td className="px-4 py-3"><span className="visual-status" data-tone={cultivo.esta_plantado ? 'success' : 'neutral'}>{cultivo.esta_plantado ? 'Plantado' : 'Sin plantar'}</span></td>
          <td className="px-4 py-3"><Actions cultivo={cultivo} onDelete={onDelete} /></td>
        </tr>)}</tbody>
      </table></div>
      <ul className="space-y-3 bg-canvas p-3 md:hidden">{data.map((cultivo) => <li key={cultivo.id} className="visual-card min-w-0 space-y-3 p-4">
        <div className="flex min-w-0 items-start gap-3"><CultivoEmblem src={cultivo.icono_url} name={cultivo.tipo} /><div className="min-w-0"><h2 className="visual-heading break-words text-base">{cultivo.nombre}</h2><p className="break-words text-sm text-ink-muted">{cultivo.tipo}</p></div></div>
        <span className="visual-status" data-tone={cultivo.esta_plantado ? 'success' : 'neutral'}>{cultivo.esta_plantado ? 'Plantado' : 'Sin plantar'}</span>
        <div className="border-t border-outline-soft pt-3"><Actions cultivo={cultivo} onDelete={onDelete} /></div>
      </li>)}</ul>
    </>}
    <nav aria-label="Páginas de cultivos" className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-soft bg-surface-muted px-4 py-3 text-sm sm:px-5">
      <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="visual-focus min-h-9 rounded-lg border border-outline-soft bg-white px-3 font-bold disabled:opacity-50">Anterior</button>
      <span className="text-center font-bold">Página {page} de {totalPages}</span>
      <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="visual-focus min-h-9 rounded-lg border border-outline-soft bg-white px-3 font-bold disabled:opacity-50">Siguiente</button>
    </nav>
  </section>;
}
