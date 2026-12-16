import Link from 'next/link';
import { FiltrosConsulta, PaginacionConsulta, TablaConsulta, enlaceConsulta, panelConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina, ProductoCatalogo } from '@/app/lib/inventario/v2-types';
import EliminarProducto from '@/app/components/productos/EliminarProducto';

export default async function ProductosPage({ searchParams }: { searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  const orden: [string, string][] = [['id', 'Identificador'], ['nombre', 'Nombre']];
  if (admin) orden.push(['precio', 'Precio de catálogo']);
  const params = parametrosConsulta(await searchParams, orden);
  const pagina = await leerInventario<Pagina<ProductoCatalogo>>('/api/productos', params);
  return <main className={panelConsulta}>
    <h1 className="text-2xl font-bold">Productos</h1>
    {admin && <Link className={enlaceConsulta} href="/dashboard/productos/create">Añadir producto</Link>}
    <FiltrosConsulta params={params} orden={orden} />
    <TablaConsulta columnas={['Producto', 'Sustancia activa', 'Presentación', 'Unidad base', ...(admin ? ['Precio de catálogo', 'Acciones'] : [])]}
      filas={pagina.data.map((producto) => ({
        id: producto.id,
        valores: [
          producto.unidad_base ? <Link className={enlaceConsulta} href={`/dashboard/inventario/${producto.id}`}>{producto.nombre}</Link> : producto.nombre,
          producto.sustancia_activa, producto.presentacion ?? '—', producto.unidad_base ?? 'Sin clasificar',
          ...(admin ? [
            producto.precio === null ? '—' : `${producto.precio} EUR`,
            <span key="acciones" className="inline-flex items-center gap-3">
              <Link className={enlaceConsulta} href={`/dashboard/productos/${producto.id}/edit`}>
                {producto.unidad_base ? 'Editar' : 'Editar o clasificar'}
              </Link>
              <EliminarProducto id={producto.id} />
            </span>,
          ] : []),
        ],
      }))} />
    <PaginacionConsulta params={params} pagination={pagina.pagination} />
  </main>;
}
