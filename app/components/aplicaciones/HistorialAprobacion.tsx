import Link from 'next/link';
import type { AplicacionV2 } from '@/app/lib/aplicaciones/v2-tipos';
import { enlaceConsulta, TablaConsulta } from '../inventario/ConsultasV2';

export default function HistorialAprobacion({ aplicacion }: { aplicacion: AplicacionV2 }) {
  const { costes, asignaciones } = aplicacion;
  if (!costes || !asignaciones) return null;
  const importes = (lineas: { coste: string; moneda: string }[]) => lineas.map(({ coste, moneda }) => `${coste} ${moneda}`).join(', ');
  const nombre = (id: number) => aplicacion.productos.find((producto) => producto.producto_id === id)?.nombre ?? `Producto #${id}`;
  return <section className="space-y-3 rounded border p-4">
    <h2 className="text-lg font-semibold">Consumo y coste histórico de la aprobación</h2>
    <p className="font-semibold">Coste total definitivo {importes(costes.total)}</p>
    <ul className="list-disc pl-5">
      {costes.por_producto.map((grupo) => <li key={grupo.producto_id}>{nombre(grupo.producto_id)} · {importes(grupo.importes)}</li>)}
      {costes.por_parcela.map((grupo) => <li key={`parcela-${grupo.parcela_id}`}>Parcela #{grupo.parcela_id} · {importes(grupo.importes)}</li>)}
    </ul>
    <TablaConsulta columnas={['Parcela', 'Producto', 'Lote', 'Partida', 'Adquisición', 'Cantidad', 'Coste', 'Movimiento de salida']}
      filas={asignaciones.map((linea) => ({ id: linea.movimiento_id, valores: [
        `#${linea.parcela_id}`, nombre(linea.producto_id), `#${linea.lote_id}`, `#${linea.partida_id}`,
        linea.adquisicion_id ? `#${linea.adquisicion_id}` : 'Sin adquisición',
        linea.cantidad, importes([linea]),
        <Link key="movimiento" className={enlaceConsulta}
          href={`/dashboard/inventario/${linea.producto_id}/historial/movimientos?lote_id=${linea.lote_id}`}>#{linea.movimiento_id}</Link>,
      ] }))} />
    {aplicacion.modalidad_anulacion === 'con_reintegro' && <p>El historial de movimientos de cada lote incluye los reintegros de la anulación.</p>}
  </section>;
}
