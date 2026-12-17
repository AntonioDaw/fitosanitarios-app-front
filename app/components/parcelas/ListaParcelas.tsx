'use client';

import type { Parcela } from '@/app/types';
import { useListNavigation } from '@/app/hooks/useListNavigation';
import PaginatedTable from './PaginatedTable';

export default function ListaParcelas({ data, page, totalPages, search }: {
  data: Parcela[]; page: number; totalPages: number; search: string;
}) {
  const nav = useListNavigation(search);
  return <PaginatedTable data={data} page={page} totalPages={totalPages}
    query={nav.query} setQuery={nav.setQuery} onPageChange={nav.setPage} onDelete={nav.refetch} />;
}
