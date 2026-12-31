import RecetaFormV2 from '@/app/components/tratamientos/RecetaFormV2';
import { accionesPagina, pagina, panel, titulo, volver } from '@/app/components/tratamientos/Presentacion';
import { PaginacionConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

export default async function NuevoTratamiento({ searchParams }: { searchParams: Promise<Consulta> }) {
  await usuarioInventario(true);
  const params = parametrosConsulta(await searchParams, []);
  params.set('per_page', '100');
  const tipos = await leerInventario<Pagina<{ id: number; nombre: string }>>('/api/tipos', params);
  return <main className={pagina}>
    <header>{volver}<h1 className={titulo}>Nuevo tratamiento</h1>
      <p className="mt-1 text-sm text-ink-muted">Al crear el tratamiento, su primera receta entra en vigor.</p></header>
    <section className={panel}>
      {tipos.pagination.last_page > 1 && <div className={accionesPagina}>Tipos de cultivo<PaginacionConsulta params={params} pagination={tipos.pagination} /></div>}
      <RecetaFormV2 tipos={tipos.data} />
    </section>
  </main>;
}
