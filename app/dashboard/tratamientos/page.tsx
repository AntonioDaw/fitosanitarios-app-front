import Link from 'next/link';
import { PaginacionConsulta, TablaConsulta, enlaceConsulta, panelConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import type { TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';

export default async function Tratamientos({ searchParams }: { searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  const params = parametrosConsulta(await searchParams, [], [['1', 'Activo'], ['2', 'Finalizado']]);
  const pagina = await leerInventario<Pagina<TratamientoV2>>('/api/v2/tratamientos', params);
  return <main className={panelConsulta}>
    <h1 className="text-2xl font-bold">Tratamientos</h1>
    {admin && <nav className="flex flex-wrap gap-4">
      <Link href="/dashboard/tratamientos/nuevo" className={enlaceConsulta}>Nuevo tratamiento</Link>
      <Link href="/dashboard/tratamientos/legado" className={enlaceConsulta}>Tratamientos legados</Link>
    </nav>}
    <form className="flex flex-wrap gap-3 items-end">
      <label className="grid gap-1">Buscar <input name="search" defaultValue={params.get('search') ?? ''} maxLength={255} className="rounded border p-2" /></label>
      <label className="grid gap-1">Estado <select name="estado" defaultValue={params.get('estado') ?? ''} className="rounded border p-2">
        <option value="">Todos</option><option value="1">Activos</option><option value="2">Finalizados</option>
      </select></label>
      <button className="bg-blue-700 rounded px-4 py-2 text-white">Aplicar filtros</button>
    </form>
    <TablaConsulta columnas={['Tratamiento', 'Estado', 'Cultivos', 'Receta']} filas={pagina.data.map((t) => ({
      id: t.id, valores: [
        <Link key="tratamiento" href={`/dashboard/tratamientos/${t.id}`} className={enlaceConsulta}>{t.descripcion}</Link>,
        t.estado === 2 ? 'Finalizado' : 'Activo', t.cultivos.map(({ nombre }) => nombre).join(', '), t.receta.numero,
      ],
    }))} />
    <PaginacionConsulta params={params} pagination={pagina.pagination} />
  </main>;
}
