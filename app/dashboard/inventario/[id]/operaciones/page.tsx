import Link from 'next/link';
import { notFound } from 'next/navigation';
import { enlaceConsulta, idDeRuta, panelConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import OperacionSaldo from '@/app/components/inventario/OperacionSaldo';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Lote, Pagina, StockProducto } from '@/app/lib/inventario/v2-types';
import { loteV2, paginaV2, stockProductoV2 } from '@/app/lib/v2-response-contracts';

export default async function Operaciones({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<Consulta> }) {
  await usuarioInventario(true);
  const producto = idDeRuta((await params).id);
  const query = await searchParams;
  const tipo = query.tipo;
  if (tipo !== 'ajuste' && tipo !== 'baja_lote' && tipo !== 'baja_producto') notFound();
  const { data: [stock] } = await leerInventario<Pagina<StockProducto>>(inventarioApi, new URLSearchParams({ producto_id: String(producto) }), paginaV2(stockProductoV2));
  if (!stock) notFound();
  let lote: Lote | undefined;
  if (tipo !== 'baja_producto') {
    if (typeof query.lote_id !== 'string') notFound();
    const id = idDeRuta(query.lote_id);
    for (let pagina = 1; ; pagina++) {
      const datos = await leerInventario<Pagina<Lote>>(`${inventarioApi}/productos/${producto}/lotes`, new URLSearchParams({
        page: String(pagina), per_page: '100', ...(typeof query.lote === 'string' ? { search: query.lote.slice(0,255) } : {}),
      }), paginaV2(loteV2));
      lote = datos.data.find((item) => item.id === id);
      if (lote || pagina >= datos.pagination.last_page) break;
    }
    if (!lote || lote.saldo_version === undefined) notFound();
  }

  return <main className={`${panelConsulta} max-w-2xl`}>
    <Link href={`/dashboard/inventario/${producto}`} className={enlaceConsulta}>Volver a lotes</Link>
    <h1 className="text-2xl font-bold">{tipo === 'ajuste' ? 'Recuento físico' : tipo === 'baja_lote' ? 'Baja de lote' : 'Baja de existencias del producto'}</h1>
    <p>{stock.nombre}{lote && ` · ${lote.numero_lote}`}{lote?.caducado && ' · Caducado'}</p>
    <OperacionSaldo key={`${tipo}:${lote?.id ?? producto}`} tipo={tipo} id={lote?.id ?? producto} producto={producto}
      lote={lote?.id} fisico={lote?.stock_fisico ?? stock.stock_fisico} version={lote?.saldo_version ?? 0} unidad={stock.unidad_base} />
  </main>;
}
