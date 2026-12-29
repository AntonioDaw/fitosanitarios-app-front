'use client';

import type { Parcela } from '@/app/types';
import MobileTable from './MobileTable';
import DeskTable from './DeskTable';

type Props = {
  data: Parcela[];
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onDelete: () => void;
};

export default function PaginatedTable({ data, page, totalPages, onPageChange, onDelete }: Props) {
  return <section aria-label="Listado de parcelas" className="visual-card min-w-0 overflow-hidden">
    <div className="hidden md:block"><DeskTable data={data} onDelete={onDelete} /></div>
    <div className="md:hidden"><MobileTable data={data} onDelete={onDelete} /></div>
    <nav aria-label="Páginas de parcelas" className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-soft bg-surface-muted px-4 py-3 text-sm sm:px-5">
      <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}
        className="visual-focus min-h-9 rounded-lg border border-outline-soft bg-white px-3 font-bold text-ink disabled:cursor-not-allowed disabled:opacity-50">Anterior</button>
      <span className="text-center font-bold">Página {page} de {totalPages}</span>
      <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}
        className="visual-focus min-h-9 rounded-lg border border-outline-soft bg-white px-3 font-bold text-ink disabled:cursor-not-allowed disabled:opacity-50">Siguiente</button>
    </nav>
  </section>;
}
