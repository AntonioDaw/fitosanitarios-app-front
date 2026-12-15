import Link from 'next/link';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import { idDeRuta } from '@/app/components/inventario/ConsultasV2';
import { camposProducto, unidades } from '@/app/components/productos/CamposProductoV2';
import { cambiarMinimo, clasificarProducto, editarDatosProducto } from '@/app/lib/inventario/v2-actions';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina, ProductoCatalogo, StockProducto } from '@/app/lib/inventario/v2-types';

export default async function EditarProducto({ params }: { params: Promise<{ id: string }> }) {
  await usuarioInventario(true);
  const id = idDeRuta((await params).id);
  const producto = await leerInventario<ProductoCatalogo>(`/api/productos/${id}`);
  const stock = producto.unidad_base
    ? (await leerInventario<Pagina<StockProducto>>(inventarioApi, new URLSearchParams({ producto_id: String(id) }))).data[0] : undefined;
  return <main className="mx-auto max-w-2xl p-4 md:p-8 space-y-6">
    <Link href="/dashboard/productos" className="underline">Volver a productos</Link>
    <h1 className="text-2xl font-bold">Editar {producto.nombre}</h1>
    <section className="border rounded p-4 space-y-2">
      <h2 className="text-lg font-semibold">Datos del producto</h2>
      <FormularioV2 action={editarDatosProducto.bind(null, id)} campos={camposProducto(producto)} texto="Guardar datos" />
    </section>
    <section className="border rounded p-4 space-y-2">
      <h2 className="text-lg font-semibold">Unidad base</h2>
      <p>{producto.unidad_base ? 'Los cambios de unidad están sujetos al historial y al stock mínimo del producto.' : 'Confirma la unidad del producto consultando su documentación.'}</p>
      <FormularioV2 action={clasificarProducto.bind(null, id)} campos={[
        { nombre: 'unidad_base', titulo: 'Unidad base', opciones: unidades, valor: producto.unidad_base ?? '', requerido: true },
      ]} texto={producto.unidad_base ? 'Guardar unidad' : 'Clasificar producto'} />
    </section>
    {producto.unidad_base && <section className="border rounded p-4 space-y-2">
      <h2 className="text-lg font-semibold">Stock mínimo</h2>
      <p>Deja el campo vacío para retirar el umbral.</p>
      <FormularioV2 action={cambiarMinimo.bind(null, id)} campos={[
        { nombre: 'stock_minimo', titulo: `Stock mínimo (${producto.unidad_base})`, tipo: 'decimal', valor: stock?.stock_minimo ?? '' },
      ]} texto="Guardar stock mínimo" />
    </section>}
  </main>;
}
