import type { AplicacionV2, FaltanteFIFO, Importe, RevisionConsumo } from '@/app/lib/aplicaciones/v2-tipos';
import { sumarImportes, type ConsumoRevision } from '@/app/lib/aplicaciones/revision-consumos';
import { TablaConsulta } from '../inventario/ConsultasV2';

export function formatoImportes(importes: Importe[]) {
  return importes.map(({ coste, moneda }) => `${coste} ${moneda}`).join(', ') || '0.00 EUR';
}

export function FaltantesPropuesta({ faltantes, nombreProducto }: {
  faltantes: FaltanteFIFO[]; nombreProducto: (id: number) => string;
}) {
  if (!faltantes.length) return null;
  return <section className="space-y-2 border border-amber-500 rounded p-3">
    <h3 className="font-semibold text-amber-900">Existencias insuficientes</h3>
    <ul className="list-disc pl-5">
      {faltantes.map((linea) => <li key={`${linea.consumo_id}:${linea.lote_id ?? 0}`}>
        Parcela #{linea.parcela_id} · {nombreProducto(linea.producto_id)}
        {linea.lote_id && ` · lote #${linea.lote_id}`} · requiere {linea.requerida} · utilizable {linea.utilizable} · falta {linea.faltante}
      </li>)}
    </ul>
  </section>;
}

export default function PropuestaConsumo({ revision, aplicacion, consumos }: {
  revision: RevisionConsumo; aplicacion: AplicacionV2; consumos: ConsumoRevision[];
}) {
  const { propuesta, lotes } = revision;
  const producto = (id: number) => aplicacion.productos.find((p) => p.producto_id === id);
  const nombre = (id: number) => producto(id)?.nombre ?? `Producto #${id}`;
  return <section className="space-y-3">
    <h3 className="font-semibold">Propuesta FIFO · {propuesta.faltantes.length ? 'Incompleta' : 'Completa'}</h3>
    <p>La propuesta consulta las existencias sin reservarlas. El coste estimado cubre las cantidades asignadas en esta propuesta.</p>
    <TablaConsulta columnas={['Parcela y producto', 'Necesaria', 'Lote y caducidad', 'Partida', 'Saldo del lote', 'Asignada', 'Coste estimado']}
      filas={propuesta.asignaciones.map((linea, index) => {
        const lote = lotes.find(({ id }) => id === linea.lote_id);
        return { id: index, valores: [
          `#${linea.parcela_id} · ${nombre(linea.producto_id)}`,
          `${consumos.find(({ id }) => id === linea.consumo_id)?.cantidad ?? '—'} ${producto(linea.producto_id)?.unidad_base ?? ''}`,
          lote ? `${lote.numero_lote} · ${lote.caducidad ?? 'Sin fecha'}` : `Lote #${linea.lote_id} · consulta actualizada necesaria`,
          `#${linea.partida_id}${linea.adquisicion_id ? ` · adquisición #${linea.adquisicion_id}` : ''}`,
          lote?.stock_actual_utilizable ?? '—', linea.cantidad, formatoImportes([linea]),
        ] };
      })} />
    <FaltantesPropuesta faltantes={propuesta.faltantes} nombreProducto={nombre} />
    <p className="font-semibold">Total FIFO estimado {formatoImportes(propuesta.coste_estimado)}</p>
    {propuesta.asignaciones.length > 0 && <details>
      <summary>Desglose de la valoración FIFO</summary>
      <ul className="list-disc pl-5">
        {aplicacion.productos.map((item) => <li key={item.producto_id}>{item.nombre} · {formatoImportes(sumarImportes(
          propuesta.asignaciones.filter((linea) => linea.producto_id === item.producto_id),
        ))}</li>)}
        {aplicacion.parcelas.map(({ parcela_id }) => <li key={`parcela-${parcela_id}`}>Parcela #{parcela_id} · {formatoImportes(sumarImportes(
          propuesta.asignaciones.filter((linea) => linea.parcela_id === parcela_id),
        ))}</li>)}
      </ul>
    </details>}
  </section>;
}
