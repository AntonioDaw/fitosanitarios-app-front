'use client';

import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { buscarProductosReceta } from '@/app/lib/aplicaciones/v2-acciones';
import type { UnidadBase } from '@/app/lib/inventario/v2-schemas';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import { campo, etiqueta, secundario } from './Presentacion';

export type Producto = { id: number; nombre: string; unidad_base: UnidadBase };
export const unidad = (producto: Producto) => producto.unidad_base === 'l' ? 'ml/L' : 'g/L';

export default function BuscarProductos({ lineas, agregar }: { lineas: Producto[]; agregar: (producto: Producto) => void }) {
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState<Pagina<Producto>>();
  const [error, setError] = useState('');
  const [pendiente, setPendiente] = useState(false);

  async function buscar(numero: number) {
    if (pendiente) return;
    setPendiente(true);
    setError('');
    try {
      const resultado = await buscarProductosReceta(texto, numero);
      if (resultado.datos) setPagina(resultado.datos);
      else setError(resultado.mensaje);
    } catch {
      setError('No se pudo consultar el catálogo. Vuelve a buscar.');
    } finally { setPendiente(false); }
  }

  return <div className="space-y-3">
    <div className="grid min-w-0 items-end gap-2 @lg:grid-cols-[minmax(0,1fr)_auto]">
      <label className={etiqueta}>Buscar producto
        <input type="search" className={campo} placeholder="Nombre del producto" value={texto} maxLength={255} readOnly={pendiente}
          onChange={(e) => { setTexto(e.target.value); setPagina(undefined); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void buscar(1); } }} />
      </label>
      <button type="button" className={secundario} disabled={pendiente} onClick={() => buscar(1)}>
        <Search aria-hidden size={16} />{pendiente ? 'Buscando…' : 'Buscar productos'}
      </button>
    </div>
    {error && <p role="alert" className="text-sm text-danger-700">{error}</p>}
    {pagina && <div className="rounded-lg border border-outline-soft bg-white px-3 text-sm">
      {!pagina.data.length && <p role="status" className="py-3">Esta página no contiene productos activos con unidad base.</p>}
      <ul className="divide-y divide-outline-soft">{pagina.data.map((producto) => {
        const elegido = lineas.some((p) => p.id === producto.id);
        return <li key={producto.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>{producto.nombre} · {unidad(producto)}</span>
          <button type="button" className="visual-focus inline-flex min-h-10 items-center gap-1 font-bold text-brand-900 disabled:text-ink-muted"
            disabled={pendiente || lineas.length >= 50 || elegido} onClick={() => agregar(producto)}
            aria-label={`${elegido ? 'Añadido' : 'Añadir'} ${producto.nombre}`}>
            {!elegido && <Plus aria-hidden size={16} />}{elegido ? 'Añadido' : 'Añadir'}
          </button>
        </li>;
      })}</ul>
      <nav className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-soft py-2" aria-label="Páginas de productos">
        <button type="button" className={secundario} disabled={pendiente || pagina.pagination.current_page <= 1}
          onClick={() => buscar(pagina.pagination.current_page - 1)}>Anterior</button>
        <span aria-live="polite">Página {pagina.pagination.current_page} de {pagina.pagination.last_page}</span>
        <button type="button" className={secundario} disabled={pendiente || pagina.pagination.current_page >= pagina.pagination.last_page}
          onClick={() => buscar(pagina.pagination.current_page + 1)}>Siguiente</button>
      </nav>
    </div>}
  </div>;
}
