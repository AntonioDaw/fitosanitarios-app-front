import InfoCard from '@/app/components/InfoCard';
import SectoresTable from '@/app/components/SectoresTable';
import {fetchTableData, fetchTipos } from '@/app/lib/api';
import { bebas_Neue } from '@/app/ui/fonts';
import { auth } from '@/auth';
import Link from 'next/link';
import { contarAvisos } from '@/app/lib/inventario/administracion';
import { leerInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';





const Dashboard = async () => {
  const admin = (await auth())?.user.role === 'admin';
  const indicadores = [
    { nombre: 'Aplicaciones pendientes', ruta: '/aplicaciones?estado=pendiente', api: '/aplicaciones?estado=pendiente' },
    { nombre: 'Stock actual bajo mínimo, sin déficit proyectado', ruta: '/inventario?estado=bajo_minimo_actual', api: '/inventario?estado=bajo_minimo_actual' },
    { nombre: 'Proyección bajo mínimo, sin déficit', ruta: '/inventario?estado=bajo_minimo_proyectado', api: '/inventario?estado=bajo_minimo_proyectado' },
    { nombre: 'Proyección negativa, prioridad máxima', ruta: '/inventario?estado=deficit_proyectado', api: '/inventario?estado=deficit_proyectado' },
    { nombre: 'Incidencias abiertas', ruta: '/inventario/incidencias?estado=abierta', api: '/inventario/incidencias?estado=abierta' },
  ];
  const [resumen, avisos, cultivos] = await Promise.all([
    admin ? Promise.all(indicadores.map(async (i) => {
      try {
        const datos = await leerInventario<Pagina<unknown>>(`/api/v2${i.api}&per_page=1`);
        return { ...i, total: datos.pagination.total };
      } catch { return { ...i, total: null }; }
    })) : Promise.resolve([]),
    admin ? contarAvisos() : Promise.resolve(null),
    fetchTipos(),
  ]);
  const sectoresPorCultivo = await Promise.all(
    cultivos.map((cultivo: { id: number; }) => fetchTableData(cultivo.id))
  );

  return (
    <main>
      <h1 className={`${bebas_Neue}.className} mb-4 text-xl md:text-2xl`}>Dashboard</h1>
      {admin && <section className="space-y-3 mb-6">
        <h2 className="text-lg font-semibold">Resumen de inventario y aplicaciones</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...resumen, { nombre: 'Notificaciones sin leer', ruta: '/inventario/notificaciones', total: avisos }].map((i) =>
            <Link key={i.nombre} className="border rounded p-3 hover:bg-blue-50" href={`/dashboard${i.ruta}`}>
              {i.nombre} <strong className="block">{i.total ?? 'No disponible'}</strong>
            </Link>)}
        </div>
        <p>Cada producto se cuenta una sola vez, según su estado operativo de mayor gravedad. El déficit proyectado tiene prioridad sobre los avisos de mínimo.</p>
      </section>}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cultivos.map((cultivo: { id: React.Key | null | undefined; nombre: string; icono_url: string; }, index:number) => (
          <div key={cultivo.id} className="flex flex-col">
            <InfoCard
              title={cultivo.nombre}
              image_url={cultivo.icono_url}
              className="mb-4"
            />
 
            <SectoresTable sectores={sectoresPorCultivo[index]} />
 
          </div>
        ))}
      </div>
    </main>
  );
};

export default Dashboard;
