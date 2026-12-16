import Link from 'next/link';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import type { Pagina } from '@/app/lib/inventario/v2-types';

export type Consulta = Record<string, string | string[] | undefined>;
type Opcion = [string, string];

export function idDeRuta(value: string) {
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id)) notFound();
  return id;
}

export function parametrosConsulta(query: Consulta, orden: Opcion[], filtros: Opcion[] = [], filtro = 'estado') {
  const params = new URLSearchParams();
  if (typeof query.search === 'string' && query.search.trim()) params.set('search', query.search.trim().slice(0, 255));
  if (typeof query.page === 'string' && /^[1-9]\d{0,8}$/.test(query.page)) params.set('page', query.page);
  if (orden.some(([key]) => key === query.sort_by)) params.set('sort_by', String(query.sort_by));
  if (query.sort_dir === 'asc' || query.sort_dir === 'desc') params.set('sort_dir', query.sort_dir);
  if (filtros.some(([key]) => key === query[filtro])) params.set(filtro, String(query[filtro]));
  return params;
}

export function FiltrosConsulta({ params, orden, filtros, filtro = 'estado', etiqueta = 'Estado', fechas = false }: {
  params: URLSearchParams; orden: Opcion[]; filtros?: Opcion[]; filtro?: string; etiqueta?: string; fechas?: boolean;
}) {
  return <form className="flex flex-wrap items-end gap-3 my-4">
    {params.has('lote_id') && <input type="hidden" name="lote_id" value={params.get('lote_id') ?? ''} />}
    {fechas && <>
      <label className="grid gap-1">Desde <input type="date" name="desde" className="border rounded p-2" defaultValue={params.get('desde') ?? ''} /></label>
      <label className="grid gap-1">Hasta <input type="date" name="hasta" className="border rounded p-2" defaultValue={params.get('hasta') ?? ''} /></label>
    </>}
    <label className="grid gap-1">Buscar <input className="border rounded p-2" name="search" defaultValue={params.get('search') ?? ''} maxLength={255} /></label>
    {filtros && <label className="grid gap-1">{etiqueta} <select className="border rounded p-2" name={filtro} defaultValue={params.get(filtro) ?? ''}>
      <option value="">Todos</option>{filtros.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>}
    <label className="grid gap-1">Ordenar por <select className="border rounded p-2" name="sort_by" defaultValue={params.get('sort_by') ?? ''}>
      <option value="">Predeterminado</option>{orden.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    <label className="grid gap-1">Dirección <select className="border rounded p-2" name="sort_dir" defaultValue={params.get('sort_dir') ?? ''}>
      <option value="">Predeterminada</option><option value="asc">Ascendente</option><option value="desc">Descendente</option>
    </select></label>
    <button className="bg-blue-700 text-white rounded px-4 py-2">Aplicar filtros</button>
  </form>;
}

export function PaginacionConsulta({ params, pagination }: { params: URLSearchParams; pagination: Pagina<unknown>['pagination'] }) {
  const { current_page: actual, last_page: ultima, total } = pagination;
  const enlace = (page: number) => {
    const query = new URLSearchParams(params);
    query.set('page', String(page));
    return `?${query}`;
  };
  return <nav className="my-4 flex flex-wrap gap-4 items-center" aria-label="Paginación">
    {actual > 1 && <Link className="text-blue-800 underline" href={enlace(Math.min(actual - 1, ultima))}>Anterior</Link>}
    <span>Página {actual} de {ultima} · {total} resultados</span>
    {actual < ultima && <Link className="text-blue-800 underline" href={enlace(actual + 1)}>Siguiente</Link>}
  </nav>;
}

export function TablaConsulta({ columnas, filas }: { columnas: string[]; filas: { id: number; valores: ReactNode[] }[] }) {
  if (!filas.length) return <p className="my-4">No hay resultados para esta consulta.</p>;
  return <div className="overflow-x-auto border rounded">
    <table className="w-full text-sm text-left">
      <thead className="bg-slate-100"><tr>{columnas.map((columna) => <th key={columna} scope="col" className="p-3">{columna}</th>)}</tr></thead>
      <tbody>{filas.map(({ id, valores }) => <tr key={id} className="border-t">{valores.map((valor, index) => <td key={index} className="p-3">{valor}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export const enlaceConsulta = 'text-blue-800 underline';
export const panelConsulta = 'mx-auto max-w-7xl p-4 md:p-8 space-y-4';
