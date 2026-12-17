import Link from 'next/link';
import { FiltrosConsulta, PaginacionConsulta, TablaConsulta, enlaceConsulta, panelConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import { estadosStock, type Pagina, type StockProducto } from '@/app/lib/inventario/v2-types';
import { paginaV2, stockProductoV2 } from '@/app/lib/v2-response-contracts';

export default async function InventarioPage({ searchParams }: { searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  const orden: [string, string][] = [
    ['nombre', 'Producto'], ['stock_fisico', 'Stock físico'], ['stock_actual_utilizable', 'Stock utilizable'],
    ['consumo_pendiente', 'Consumo pendiente'], ['stock_tras_aprobacion', 'Stock tras aprobación'],
  ];
  const filtros = Object.entries(estadosStock);
  const params = parametrosConsulta(await searchParams, orden, filtros);
  const pagina = await leerInventario<Pagina<StockProducto>>(inventarioApi, params, paginaV2(stockProductoV2));
  return <main className={panelConsulta}>
    <h1 className="text-2xl font-bold">Inventario</h1>
    {admin && <Link className={enlaceConsulta} href="/dashboard/inventario/incidencias">Incidencias de inventario</Link>}
    <p>El stock tras aprobación resta el consumo pendiente del stock utilizable. Es una proyección sin reserva de existencias.</p>
    {admin && <p>Para registrar una recepción, abre el producto correspondiente. Los productos sin unidad se clasifican desde <Link className={enlaceConsulta} href="/dashboard/productos">Productos</Link>.</p>}
    <FiltrosConsulta params={params} orden={orden} filtros={filtros} />
    <TablaConsulta columnas={['Producto', 'Unidad', 'Stock físico', 'Stock utilizable', 'Consumo pendiente', 'Stock tras aprobación', 'Stock mínimo', 'Estado', ...(admin ? ['Valor físico / utilizable'] : [])]}
      filas={pagina.data.map((item) => ({
        id: item.id,
        valores: [
          <Link key="producto" className={enlaceConsulta} href={`/dashboard/inventario/${item.id}`}>{item.nombre}</Link>,
          item.unidad_base, item.stock_fisico,
          <span key="utilizable" className={item.bajo_minimo_actual ? 'font-semibold text-amber-900' : ''}>{item.stock_actual_utilizable}</span>,
          item.consumo_pendiente,
          <span key="proyeccion" className={item.estado_inventario === 'deficit_proyectado' ? 'font-bold text-red-800' : ''}>{item.stock_tras_aprobacion}</span>,
          item.stock_minimo ?? 'Sin mínimo',
          <span key="estado" className={item.estado_inventario === 'deficit_proyectado' ? 'font-bold text-red-800' :
            item.estado_inventario.startsWith('bajo_minimo') ? 'font-semibold text-amber-900' : ''}>
            {estadosStock[item.estado_inventario]}
          </span>,
          ...(admin ? [item.valoraciones?.map((valor) => `${valor.valor_fisico} / ${valor.valor_utilizable} ${valor.moneda}`).join(', ') || '—'] : []),
        ],
      }))} />
    <PaginacionConsulta params={params} pagination={pagina.pagination} />
  </main>;
}
