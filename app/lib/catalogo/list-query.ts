import { estadoTerritorio, type EstadoTerritorio } from '../territorio/contratos.ts';

export type ListSearchParams = { search?: string | string[]; page?: string | string[]; estado?: string | string[] };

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

export function parseTerritoryQuery(params: ListSearchParams) {
  return { ...parseListQuery(params), estado: estadoTerritorio(params.estado) };
}

export function territoryHref(path: string, search: string, page: number, estado: EstadoTerritorio): string {
  const url = new URL(listHref(path, search, page), 'http://localhost');
  if (estado !== 'activos') url.searchParams.set('estado', estado);
  return `${url.pathname}${url.search}`;
}
