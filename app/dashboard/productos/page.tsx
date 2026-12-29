import Link from 'next/link';
import { cookies } from 'next/headers';
import { Package, Plus } from 'lucide-react';
import { PaginacionConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import EliminarProducto from '@/app/components/productos/EliminarProducto';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina, ProductoCatalogo } from '@/app/lib/inventario/v2-types';

const ordenBase: [string, string][] = [['id', 'Identificador'], ['nombre', 'Nombre']];
const unidad = (producto: ProductoCatalogo) => producto.unidad_base === 'l' ? 'Litros (L)' : producto.unidad_base === 'kg' ? 'Kilogramos (kg)' : 'Sin clasificar';

function Acciones({ producto }: { producto: ProductoCatalogo }) {
  return <div className="flex flex-wrap items-center gap-2">
    <Link href={`/dashboard/productos/${producto.id}/edit`} className="visual-focus inline-flex min-h-10 items-center rounded-lg border border-outline-soft px-3 text-sm font-bold text-brand-900">
      {producto.unidad_base ? 'Editar' : 'Editar o clasificar'}
    </Link>
    <EliminarProducto id={producto.id} nombre={producto.nombre} />
  </div>;
}

function Nombre({ producto }: { producto: ProductoCatalogo }) {
  return <strong className="break-words">{producto.nombre}</strong>;
}

function InventarioLink({ producto }: { producto: ProductoCatalogo }) {
  return producto.unidad_base && <Link href={`/dashboard/inventario/${producto.id}`} className="visual-focus mt-1 block w-fit text-sm font-bold text-brand-900 underline underline-offset-4">Ver inventario</Link>;
}

export default async function ProductosPage({ searchParams }: { searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  if (process.env.E2E_PARCELAS_FAULTS === '1') {
    const fault = (await cookies()).get('e2e_productos_fault')?.value;
    if (fault === 'query') throw new Error('Fallo de consulta E2E de productos');
    if (fault === 'loading') await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const orden: [string, string][] = admin ? [...ordenBase, ['precio', 'Precio de catálogo']] : ordenBase;
  const params = parametrosConsulta(await searchParams, orden);
  const pagina = await leerInventario<Pagina<ProductoCatalogo>>('/api/productos', params);
  return <main className="visual-system mx-auto w-full max-w-6xl min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><p className="text-sm font-bold text-brand-900">Catálogo</p><h1 id="titulo-productos" tabIndex={-1} className="visual-heading visual-focus text-2xl sm:text-3xl">Productos</h1><p className="mt-1 text-sm text-ink-muted">Consulta la clasificación y los datos de cada producto.</p></div>
      {admin && <Link href="/dashboard/productos/create" className="visual-focus inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-900 px-4 font-bold text-white"><Plus aria-hidden="true" size={18} />Añadir producto</Link>}
    </header>
    <form aria-label="Buscar y ordenar productos" className="visual-card grid min-w-0 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_auto_auto] xl:items-end">
      <label className="grid min-w-0 gap-1 text-sm font-bold">Buscar<input type="search" name="search" maxLength={255} defaultValue={params.get('search') ?? ''} placeholder="Nombre del producto" className="visual-focus min-h-11 w-full min-w-0 rounded-lg border border-outline-soft px-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-bold">Ordenar por<select name="sort_by" defaultValue={params.get('sort_by') ?? ''} className="visual-focus min-h-11 rounded-lg border border-outline-soft bg-white px-3 font-normal"><option value="">Predeterminado</option>{orden.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}</select></label>
      <label className="grid gap-1 text-sm font-bold">Dirección<select name="sort_dir" defaultValue={params.get('sort_dir') ?? ''} className="visual-focus min-h-11 rounded-lg border border-outline-soft bg-white px-3 font-normal"><option value="">Predeterminada</option><option value="asc">Ascendente</option><option value="desc">Descendente</option></select></label>
      <button className="visual-focus min-h-11 rounded-lg border border-brand-900 px-4 font-bold text-brand-900">Aplicar filtros</button>
    </form>
    <section aria-label="Listado de productos" className="visual-card min-w-0 overflow-hidden">
      {pagina.data.length === 0 ? <p role="status" className="p-8 text-center text-ink-muted">No hay productos para esta búsqueda.</p> : <>
        <div className="hidden xl:block"><table className="w-full table-fixed border-collapse text-left text-sm"><thead className="bg-surface-muted text-xs uppercase tracking-wide text-ink-muted"><tr>
          <th scope="col" className={`${admin ? 'w-[21%]' : 'w-[30%]'} px-4 py-4`}>Producto</th><th scope="col" className={`${admin ? 'w-[18%]' : 'w-[30%]'} px-4 py-4`}>Sustancia activa</th><th scope="col" className={`${admin ? 'w-[12%]' : 'w-[20%]'} px-4 py-4`}>Presentación</th><th scope="col" className={`${admin ? 'w-[14%]' : 'w-[20%]'} px-4 py-4`}>Unidad base</th>{admin && <><th scope="col" className="w-[15%] px-4 py-4">Precio</th><th scope="col" className="w-[20%] px-4 py-4">Acciones</th></>}
        </tr></thead><tbody>{pagina.data.map((producto) => <tr key={producto.id} className="border-t border-outline-soft align-top">
          <td className="break-words px-4 py-4"><Nombre producto={producto} /><InventarioLink producto={producto} /></td><td className="break-words px-4 py-4">{producto.sustancia_activa}{producto.uso && <span className="mt-1 block text-ink-muted">{producto.uso}</span>}</td><td className="break-words px-4 py-4">{producto.presentacion ?? '—'}</td><td className="px-4 py-4"><span className="visual-status" data-tone={producto.unidad_base ? 'success' : 'warning'}>{unidad(producto)}</span></td>
          {admin && <><td className="break-words px-4 py-4">{producto.precio === null ? '—' : `${producto.precio} EUR`}</td><td className="px-4 py-3"><Acciones producto={producto} /></td></>}
        </tr>)}</tbody></table></div>
        <ul className="space-y-3 bg-canvas p-3 xl:hidden">{pagina.data.map((producto) => <li key={producto.id} className="visual-card min-w-0 space-y-3 p-4">
          <div className="flex min-w-0 items-start gap-3"><span className="visual-icon"><Package aria-hidden="true" size={20} /></span><div className="min-w-0"><h2 className="visual-heading break-words text-base"><Nombre producto={producto} /></h2><InventarioLink producto={producto} /><p className="break-words text-sm text-ink-muted">{producto.sustancia_activa}</p>{producto.uso && <p className="mt-1 break-words text-sm text-ink-muted">{producto.uso}</p>}</div></div>
          <span className="visual-status" data-tone={producto.unidad_base ? 'success' : 'warning'}>{unidad(producto)}</span>
          <dl className="grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-ink-muted">Presentación</dt><dd className="break-words font-bold">{producto.presentacion ?? '—'}</dd></div>{admin && <div><dt className="text-ink-muted">Precio de catálogo</dt><dd className="font-bold">{producto.precio === null ? '—' : `${producto.precio} EUR`}</dd></div>}</dl>
          {admin && <div className="border-t border-outline-soft pt-3"><Acciones producto={producto} /></div>}
        </li>)}</ul>
      </>}
      <div className="border-t border-outline-soft bg-surface-muted px-4 py-1 text-sm"><PaginacionConsulta params={params} pagination={pagina.pagination} /></div>
    </section>
  </main>;
}
