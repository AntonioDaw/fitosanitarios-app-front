'use server';

import { readBody } from '../crud-responses';
import { pageResource, parcelaResource } from '../legacy-contracts';
import { requestLaravelWithAuth } from '../laravel-auth';

export async function fetchTableParcela(query?: string, currentPage?: number) {
  const params = new URLSearchParams();
  if (query) params.set('search', query.slice(0, 255));
  if (currentPage) params.set('page', String(currentPage));
  return readBody(await requestLaravelWithAuth(`/api/parcelas${params.size ? `?${params}` : ''}`), pageResource(parcelaResource));
}
