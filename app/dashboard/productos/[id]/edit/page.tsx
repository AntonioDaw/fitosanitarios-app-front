import Link from 'next/link';
import { ArrowLeft, Package } from 'lucide-react';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import { idDeRuta } from '@/app/components/inventario/ConsultasV2';
import { camposProducto, unidades } from '@/app/components/productos/CamposProductoV2';
import { cambiarMinimo, clasificarProducto } from '@/app/lib/inventario/v2-actions';
import { guardarFicha } from '@/app/lib/productos/guardarFicha';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina, ProductoCatalogo, StockProducto } from '@/app/lib/inventario/v2-types';

export default async function EditarProducto({ params }: { params: Promise<{ id: string }> }) {
  await usuarioInventario(true);
  const id = idDeRuta((await params).id);
  const producto = await leerInventario<ProductoCatalogo>(`/api/productos/${id}`);
  const stock = producto.unidad_base
    ? (await leerInventario<Pagina<StockProducto>>(inventarioApi, new URLSearchParams({ producto_id: String(id) }))).data[0] : undefined;
  return <main className="visual-system productos-form mx-auto w-full max-w-3xl min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/productos" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a productos</Link>
    <header className="visual-card flex min-w-0 items-center gap-3 p-4 sm:p-6"><span className="visual-icon"><Package aria-hidden="true" size={20} /></span><div className="min-w-0"><p className="text-sm text-ink-muted">Catálogo · Producto #{producto.id}</p><h1 className="visual-heading break-words text-xl sm:text-2xl">Editar {producto.nombre}</h1></div></header>
    <section className="visual-card space-y-4 p-4 sm:p-6">
      <h2 className="visual-heading border-b border-outline-soft pb-3 text-lg">Datos del producto</h2>
      <FormularioV2 action={guardarFicha.bind(null, id)} campos={camposProducto(producto)} texto="Guardar datos" />
    </section>
    <section className="visual-card space-y-4 p-4 sm:p-6">
      <h2 className="visual-heading border-b border-outline-soft pb-3 text-lg">Unidad base</h2>
      <p className="text-sm text-ink-muted">{producto.unidad_base
        ? `La unidad guardada es ${producto.unidad_base === 'l' ? 'litros (L)' : 'kilogramos (kg)'}. Los cambios están sujetos al historial y al stock mínimo del producto.`
        : 'Confirma la unidad del producto consultando su documentación.'}</p>
      <FormularioV2 key={producto.unidad_base ?? 'pendiente'} action={clasificarProducto.bind(null, id)} campos={[
        { nombre: 'unidad_base', titulo: 'Unidad base', opciones: unidades, valor: producto.unidad_base ?? '', requerido: true },
      ]} texto={producto.unidad_base ? 'Guardar unidad' : 'Clasificar producto'} />
    </section>
    {producto.unidad_base && <section className="visual-card space-y-4 p-4 sm:p-6">
      <h2 className="visual-heading border-b border-outline-soft pb-3 text-lg">Stock mínimo</h2>
      <p className="text-sm text-ink-muted">Deja el campo vacío para retirar el umbral.</p>
      <FormularioV2 key={producto.unidad_base} action={cambiarMinimo.bind(null, id)} campos={[
        { nombre: 'stock_minimo', titulo: `Stock mínimo (${producto.unidad_base})`, tipo: 'decimal', valor: stock?.stock_minimo ?? '' },
      ]} texto="Guardar stock mínimo" />
    </section>}
  </main>;
}
