import Link from 'next/link';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import { camposProducto, unidades } from '@/app/components/productos/CamposProductoV2';
import { altaProductoV2 } from '@/app/lib/inventario/v2-actions';
import { usuarioInventario } from '@/app/lib/inventario/v2-api';

export default async function CrearProducto() {
  await usuarioInventario(true);
  return <main className="mx-auto max-w-2xl p-4 md:p-8 space-y-4">
    <Link href="/dashboard/productos" className="underline">Volver a productos</Link>
    <h1 className="text-2xl font-bold">Nuevo producto</h1>
    <FormularioV2 action={altaProductoV2} campos={[
      ...camposProducto(),
      { nombre: 'unidad_base', titulo: 'Unidad base', opciones: unidades, requerido: true },
    ]} texto="Crear producto" />
  </main>;
}
