'use client';

import type { Parcela } from '@/app/types';
import { useListNavigation } from '@/app/hooks/useListNavigation';
import PaginatedTable from './PaginatedTable';
import type { EstadoTerritorio } from '@/app/lib/territorio/contratos';
import Link from 'next/link';

export default function ListaParcelas({ data, page, totalPages, search, estado }: {
  data: Parcela[]; page: number; totalPages: number; search: string; estado: EstadoTerritorio;
}) {
  const nav = useListNavigation(search, estado);
  return <>
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-6 pt-4">
      <label>Estado <select aria-label="Estado de parcelas" value={estado} onChange={(e) => nav.setEstado(e.target.value as EstadoTerritorio)} className="rounded border p-2">
        <option value="activos">Activos</option><option value="inactivos">Inactivos</option><option value="todos">Todos</option>
      </select></label>
      <Link href="/dashboard/sectores" className="underline">Ver sectores</Link>
    </div>
    <PaginatedTable data={data} page={page} totalPages={totalPages}
      query={nav.query} setQuery={nav.setQuery} onPageChange={nav.setPage} onDelete={nav.refetch} />
  </>;
}
