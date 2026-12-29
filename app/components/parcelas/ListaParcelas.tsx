'use client';

import Link from 'next/link';
import { LayoutGrid, Plus, Search } from 'lucide-react';
import type { Parcela } from '@/app/types';
import type { EstadoTerritorio } from '@/app/lib/territorio/contratos';
import { useListNavigation } from '@/app/hooks/useListNavigation';
import PaginatedTable from './PaginatedTable';

export default function ListaParcelas({ data, page, totalPages, search, estado }: {
  data: Parcela[]; page: number; totalPages: number; search: string; estado: EstadoTerritorio;
}) {
  const nav = useListNavigation(search, estado);

  return <main className="visual-system mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
    <h1 className="sr-only">Parcelas</h1>

    <section aria-label="Filtros de parcelas" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="parcelas-estado" className="text-sm font-bold">Estado</label>
        <select id="parcelas-estado" aria-label="Estado de parcelas" value={estado}
          onChange={(event) => nav.setEstado(event.target.value as EstadoTerritorio)}
          className="visual-focus min-h-10 rounded-lg border border-outline-soft bg-white px-3 text-ink">
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
          <option value="todos">Todos</option>
        </select>
        <Link href="/dashboard/sectores" className="visual-focus ml-auto inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4">
          <LayoutGrid aria-hidden="true" size={17} />Ver sectores
        </Link>
      </div>
      <div className="flex flex-wrap items-stretch gap-3">
        <label htmlFor="parcelas-search" className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Buscar parcela</span>
          <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input id="parcelas-search" type="search" value={nav.query} maxLength={255}
            onChange={(event) => nav.setQuery(event.target.value)} placeholder="Buscar parcela..."
            className="visual-focus min-h-11 w-full rounded-lg border border-outline-soft bg-white py-2 pl-10 pr-3 text-ink placeholder:text-ink-muted" />
        </label>
        <Link href="/dashboard/parcelas/create" className="visual-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-900 px-5 font-bold text-white hover:bg-brand-700">
          <Plus aria-hidden="true" size={18} />Crear
        </Link>
      </div>
    </section>

    <PaginatedTable data={data} page={page} totalPages={totalPages}
      onPageChange={nav.setPage} onDelete={nav.refetch} />
  </main>;
}
