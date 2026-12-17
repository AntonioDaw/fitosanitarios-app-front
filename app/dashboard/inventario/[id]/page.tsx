import Link from 'next/link';
import { FiltrosConsulta, PaginacionConsulta, TablaConsulta, enlaceConsulta, idDeRuta, panelConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import { rectificarCaducidad } from '@/app/lib/inventario/v2-actions';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Lote, Pagina, ProductoCatalogo } from '@/app/lib/inventario/v2-types';
import { loteV2, paginaV2 } from '@/app/lib/v2-response-contracts';

export default async function LotesProducto({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Consulta>;
}) {
  const admin = (await usuarioInventario()).role === 'admin';
  const id = idDeRuta((await params).id);
  const base = `/dashboard/inventario/${id}`;
  const orden: [string, string][] = [['numero_lote', 'Número de lote'], ['caducidad', 'Caducidad'], ['stock_fisico', 'Stock físico'], ['stock_actual_utilizable', 'Stock utilizable']];
  const filtros: [string, string][] = [['1', 'Caducados'], ['0', 'Utilizables por fecha']];
  const consulta = parametrosConsulta(await searchParams, orden, filtros, 'caducado');
  const [producto, lotes] = await Promise.all([
    leerInventario<ProductoCatalogo>(`/api/productos/${id}`),
    leerInventario<Pagina<Lote>>(`${inventarioApi}/productos/${id}/lotes`, consulta, paginaV2(loteV2)),
  ]);
  return <main className={panelConsulta}>
    <Link href="/dashboard/inventario" className={enlaceConsulta}>Volver a inventario</Link>
    <h1 className="text-2xl font-bold">Lotes de {producto.nombre}</h1>
    <p>Unidad base: {producto.unidad_base}. El stock físico incluye lotes caducados.</p>
    {admin && <nav aria-label="Operaciones del producto" className="flex flex-wrap gap-4">
      {Boolean(producto.estado) && <Link href={`/dashboard/inventario/recepcion/${id}`} className={enlaceConsulta}>Registrar recepción</Link>}
      <Link href={`/dashboard/productos/${id}/edit`} className={enlaceConsulta}>Editar producto y stock mínimo</Link>
      <Link href={`${base}/historial/adquisiciones`} className={enlaceConsulta}>Historial de adquisiciones</Link>
      <Link href={`${base}/historial/movimientos`} className={enlaceConsulta}>Historial de movimientos</Link>
      <Link href={`${base}/operaciones?tipo=baja_producto`} className={enlaceConsulta}>Baja de existencias del producto</Link>
    </nav>}
    <FiltrosConsulta params={consulta} orden={orden} filtros={filtros} filtro="caducado" etiqueta="Caducidad" />
    <TablaConsulta columnas={['Lote', 'Caducidad', 'Stock físico', 'Stock utilizable', ...(admin ? ['Valor físico / utilizable', 'Detalle y rectificación'] : [])]}
      filas={lotes.data.map((lote) => ({
        id: lote.id, valores: [
          lote.numero_lote,
          <span key="caducidad" className={lote.caducado ? 'font-semibold text-red-800' : ''}>{lote.caducidad ?? 'Sin fecha'}{lote.caducado && ' · Caducado'}</span>,
          lote.stock_fisico, lote.stock_actual_utilizable,
          ...(admin ? [
            lote.valoraciones?.map((valor) => `${valor.valor_fisico} / ${valor.valor_utilizable} ${valor.moneda}`).join(', ') || '—',
            <div key="detalle" className="space-y-2 min-w-48">
              <nav className="flex flex-wrap gap-3" aria-label={`Detalle del lote ${lote.numero_lote}`}>
                <Link href={`${base}/operaciones?tipo=ajuste&lote_id=${lote.id}&lote=${encodeURIComponent(lote.numero_lote)}`} className={enlaceConsulta}>Ajustar saldo</Link>
                <Link href={`${base}/operaciones?tipo=baja_lote&lote_id=${lote.id}&lote=${encodeURIComponent(lote.numero_lote)}`} className={enlaceConsulta}>Dar de baja lote</Link>
                <Link href={`${base}/historial/partidas?lote_id=${lote.id}`} className={enlaceConsulta}>Partidas</Link>
                <Link href={`${base}/historial/adquisiciones?lote_id=${lote.id}`} className={enlaceConsulta}>Adquisiciones</Link>
                <Link href={`${base}/historial/movimientos?lote_id=${lote.id}`} className={enlaceConsulta}>Movimientos</Link>
                <Link href={`${base}/historial/rectificaciones?lote_id=${lote.id}`} className={enlaceConsulta}>Rectificaciones</Link>
              </nav>
              {lote.caducidad_version !== undefined && <details>
                <summary className="cursor-pointer">Rectificar caducidad</summary>
                <FormularioV2 action={rectificarCaducidad.bind(null, lote.id)} caducidad={{ fecha: lote.caducidad, version: lote.caducidad_version }}
                  campos={[
                    { nombre: 'caduca_el', titulo: 'Nueva caducidad (en blanco para retirar la fecha)', tipo: 'date', valor: lote.caducidad ?? '' },
                    { nombre: 'motivo', titulo: 'Motivo', tipo: 'textarea', requerido: true, max: 4000 },
                  ]} texto="Confirmar rectificación" />
              </details>}
            </div>,
          ] : []),
        ],
      }))} />
    <PaginacionConsulta params={consulta} pagination={lotes.pagination} />
  </main>;
}
