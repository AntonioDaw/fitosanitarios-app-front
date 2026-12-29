'use client';

import Link from 'next/link';
import { Plus, Search, Sprout } from 'lucide-react';
import type { Cultivo } from '@/app/types';
import { useListNavigation } from '@/app/hooks/useListNavigation';
import PaginatedTable from './PaginatedTable';

export default function ListaCultivos({ data, page, totalPages, search }: { data: Cultivo[]; page: number; totalPages: number; search: string }) {
  const nav = useListNavigation(search);
  return <main className="visual-system mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
    <h1 className="sr-only">Cultivos</h1>
    <section aria-label="Buscar cultivos" className="flex flex-wrap items-stretch gap-3">
      <label htmlFor="cultivos-search" className="relative min-w-0 flex-1 basis-56">
        <span className="sr-only">Buscar cultivo</span><Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input id="cultivos-search" type="search" value={nav.query} maxLength={255} onChange={(event) => nav.setQuery(event.target.value)} placeholder="Buscar cultivo..."
          className="visual-focus min-h-11 w-full rounded-lg border border-outline-soft bg-white py-2 pl-10 pr-3 text-ink placeholder:text-ink-muted" />
      </label>
      <Link href="/dashboard/cultivos/plantar" className="visual-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-brand-900 px-4 font-bold text-brand-900"><Sprout aria-hidden="true" size={18} />Plantar</Link>
      <Link href="/dashboard/cultivos/create" className="visual-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-900 px-5 font-bold text-white hover:bg-brand-700"><Plus aria-hidden="true" size={18} />Crear cultivo</Link>
    </section>
    <PaginatedTable data={data} page={page} totalPages={totalPages} onPageChange={nav.setPage} onDelete={nav.refetch} />
  </main>;
}
