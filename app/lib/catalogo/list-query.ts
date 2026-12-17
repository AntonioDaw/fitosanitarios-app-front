export type ListSearchParams = { search?: string | string[]; page?: string | string[] };

/** Limita la búsqueda y descarta páginas inválidas antes de consultar Laravel. */
export function parseListQuery(params: ListSearchParams): { search: string; page: number } {
  const search = typeof params.search === 'string' ? params.search.slice(0, 255) : '';
  const rawPage = typeof params.page === 'string' ? params.page : '';
  const parsedPage = /^[1-9]\d*$/.test(rawPage) ? Number(rawPage) : 1;
  return { search, page: Number.isSafeInteger(parsedPage) ? parsedPage : 1 };
}

export function listHref(path: string, search: string, page: number): string {
  const params = new URLSearchParams();
  if (search) params.set('search', search.slice(0, 255));
  if (page > 1) params.set('page', String(page));
  return `${path}${params.size ? `?${params}` : ''}`;
}
