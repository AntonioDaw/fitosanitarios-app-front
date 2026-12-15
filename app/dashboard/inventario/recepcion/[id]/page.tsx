import Link from 'next/link';
import { notFound } from 'next/navigation';
import { idDeRuta } from '@/app/components/inventario/ConsultasV2';
import RecepcionForm from '@/app/components/inventario/RecepcionForm';
import { registrarRecepcion } from '@/app/lib/inventario/v2-actions';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina, ProductoCatalogo, Proveedor } from '@/app/lib/inventario/v2-types';

export default async function AltaRecepcion({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioInventario(true);
  const id = idDeRuta((await params).id);
  const producto = await leerInventario<ProductoCatalogo>(`/api/productos/${id}`);
  if (!producto.unidad_base || !producto.estado) notFound();
  const paginados = await leerInventario<Pagina<Proveedor>>('/api/proveedores');
  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
  return <main className="mx-auto max-w-2xl p-4 md:p-8 space-y-4">
    <Link href={`/dashboard/inventario/${id}`} className="underline">Volver a lotes</Link>
    <h1 className="text-2xl font-bold">Recepción de {producto.nombre}</h1>
    <p>Unidad base: {producto.unidad_base}. Indica la cantidad total recibida del lote.</p>
    <Link href={`/dashboard/inventario/${id}/historial/adquisiciones`} className="underline">Consultar historial de adquisiciones</Link>
    <RecepcionForm key={`${usuario.id}:${id}`} cuenta={usuario.id} producto={id} unidad={producto.unidad_base} hoy={hoy}
      proveedores={{ ...paginados, data: paginados.data.filter(({ estado }) => estado === 'activo') }}
      action={registrarRecepcion.bind(null, id, usuario.id)} />
  </main>;
}
