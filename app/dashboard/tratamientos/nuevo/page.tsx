import Link from 'next/link';
import RecetaFormV2 from '@/app/components/tratamientos/RecetaFormV2';
import { enlaceConsulta, PaginacionConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

export default async function NuevoTratamiento({ searchParams }: { searchParams: Promise<Consulta> }) {
  await usuarioInventario(true);
  const params = parametrosConsulta(await searchParams, []);
  params.set('per_page', '100');
  const tipos = await leerInventario<Pagina<{ id: number; nombre: string }>>('/api/tipos', params);
  return <main className="mx-auto max-w-3xl p-4 md:p-8 space-y-4">
    <Link href="/dashboard/tratamientos" className={enlaceConsulta}>Volver a tratamientos</Link>
    <h1 className="text-2xl font-bold">Nuevo tratamiento</h1>
    <p>Al crear el tratamiento, su primera receta entra en vigor.</p>
    {tipos.pagination.last_page > 1 && <PaginacionConsulta params={params} pagination={tipos.pagination} />}
    <RecetaFormV2 tipos={tipos.data} />
  </main>;
}
