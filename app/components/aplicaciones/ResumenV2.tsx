import { nombreVariedadRegistrada, type AplicacionV2, type ParcelaElegible, type Previsualizacion } from '@/app/lib/aplicaciones/v2-tipos';

export default function ResumenV2({ datos, nombres }: {
  datos: AplicacionV2 | Previsualizacion; nombres?: ParcelaElegible[];
}) {
  return <div className="space-y-3">
    <p>Fecha de realización {datos.fecha_realizacion} · Agua total {datos.litros_totales} L</p>
    <ul className="list-disc pl-6">{datos.productos.map((producto) => <li key={producto.producto_id}>
      {producto.nombre} · {producto.dosis_por_litro} {producto.unidad_dosis ?? (producto.unidad_base === 'l' ? 'ml/L' : 'g/L')} · total {producto.cantidad_total} {producto.unidad_base}
    </li>)}</ul>
    {datos.parcelas.map((parcela) => {
      const ubicacion = nombres?.find((p) => p.id === parcela.parcela_id);
      return <section key={parcela.parcela_id} className="rounded border p-3">
        <h3 className="font-semibold">{ubicacion?.nombre ?? `Parcela #${parcela.parcela_id}`} · cobertura {parcela.cobertura}</h3>
        <p>Agua {parcela.litros_agua} L · Sectores {parcela.sectores_ids.map((id) => ubicacion?.sectores.find((s) => s.id === id)?.numero_sector ?? `#${id}`).join(', ')}</p>
        <ul className="list-disc pl-5">{parcela.variedades_por_sector.map((variedad) => <li key={variedad.sector_id}>
          Sector {ubicacion?.sectores.find((s) => s.id === variedad.sector_id)?.numero_sector ?? `#${variedad.sector_id}`} · {nombreVariedadRegistrada(variedad.nombre)}
        </li>)}</ul>
        <ul className="list-disc pl-5">{parcela.consumos.map((consumo) => {
          const producto = datos.productos.find((p) => p.producto_id === consumo.producto_id);
          return <li key={consumo.producto_id}>{producto?.nombre ?? `Producto #${consumo.producto_id}`} · {consumo.cantidad} {producto?.unidad_base}</li>;
        })}</ul>
      </section>;
    })}
  </div>;
}
