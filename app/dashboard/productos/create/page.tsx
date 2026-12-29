import Link from 'next/link';
import { ArrowLeft, PackagePlus } from 'lucide-react';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import { camposProducto, unidades } from '@/app/components/productos/CamposProductoV2';
import { guardarFicha } from '@/app/lib/productos/guardarFicha';
import { usuarioInventario } from '@/app/lib/inventario/v2-api';

export default async function CrearProducto() {
  await usuarioInventario(true);
  return <main className="visual-system mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/productos" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a productos</Link>
    <section className="visual-card space-y-6 p-4 sm:p-6">
      <header className="flex items-center gap-3 border-b border-outline-soft pb-4"><span className="visual-icon"><PackagePlus aria-hidden="true" size={20} /></span><div><p className="text-sm text-ink-muted">Catálogo</p><h1 className="visual-heading text-xl sm:text-2xl">Nuevo producto</h1></div></header>
      <div className="productos-form">
        <FormularioV2 action={guardarFicha.bind(null, null)} campos={[
          ...camposProducto(),
          { nombre: 'unidad_base', titulo: 'Unidad base', opciones: unidades, requerido: true },
        ]} texto="Crear producto" />
      </div>
    </section>
  </main>;
}
