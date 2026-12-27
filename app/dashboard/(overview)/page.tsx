import InfoCard from '@/app/components/InfoCard';
import SectoresTable from '@/app/components/SectoresTable';
import {fetchTableData, fetchTipos } from '@/app/lib/api';
import { bebas_Neue, visualBody, visualHeading } from '@/app/ui/fonts';
import { auth } from '@/auth';
import Link from 'next/link';
import { contarAvisos } from '@/app/lib/inventario/administracion';
import { leerInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import { Bell, CircleAlert, ClipboardCheck, ClipboardList, Droplet, TrendingDown } from 'lucide-react';





const Dashboard = async () => {
  const admin = (await auth())?.user.role === 'admin';
  const indicadores = [
    { nombre: 'Aplicaciones pendientes', ruta: '/aplicaciones?estado=pendiente', api: '/aplicaciones?estado=pendiente', icono: Droplet, estado: 'Pendientes' },
    { nombre: 'Stock actual bajo mínimo, sin déficit proyectado', ruta: '/inventario?estado=bajo_minimo_actual', api: '/inventario?estado=bajo_minimo_actual', icono: ClipboardCheck, estado: 'Advertencia' },
    { nombre: 'Proyección bajo mínimo, sin déficit', ruta: '/inventario?estado=bajo_minimo_proyectado', api: '/inventario?estado=bajo_minimo_proyectado', icono: TrendingDown, estado: 'Preventivo' },
    { nombre: 'Proyección negativa, prioridad máxima', ruta: '/inventario?estado=deficit_proyectado', api: '/inventario?estado=deficit_proyectado', icono: CircleAlert, estado: 'Crítico' },
    { nombre: 'Incidencias abiertas', ruta: '/inventario/incidencias?estado=abierta', api: '/inventario/incidencias?estado=abierta', icono: ClipboardList, estado: 'Incidencias' },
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
      {admin && <section className={`visual-system ${visualBody.variable} ${visualHeading.variable} mb-6 space-y-4`}>
        <h2 className="visual-heading text-xl">Resumen de inventario y aplicaciones</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...resumen, { nombre: 'Notificaciones sin leer', ruta: '/inventario/notificaciones', total: avisos, icono: Bell, estado: 'Requiere lectura' }].map((i) => {
            const Icono = i.icono;
            const hayPendientes = i.total !== null && i.total > 0;
            const tono = i.total === null ? undefined : hayPendientes ? (i.estado === 'Crítico' ? 'danger' : 'warning') : 'success';
            const estado = i.total === null ? 'No disponible' : hayPendientes ? i.estado : 'Al día';
            return <Link key={i.nombre} className="visual-card visual-focus flex min-h-32 flex-col justify-between gap-3 p-4 transition-colors hover:bg-surface-muted" href={`/dashboard${i.ruta}`}>
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-sm font-bold leading-5 text-ink-muted [overflow-wrap:anywhere]">{i.nombre}</span>
                <span className="visual-icon" aria-hidden="true"><Icono size={20} strokeWidth={1.8} /></span>
              </span>
              <span className="flex flex-wrap items-end justify-between gap-2">
                <strong className="visual-heading text-3xl tabular-nums [overflow-wrap:anywhere]">{i.total ?? 'No disponible'}</strong>
                <span className="visual-status" data-tone={tono}>{estado}</span>
              </span>
            </Link>;
          })}
        </div>
        <p className="visual-card px-4 py-3 text-sm leading-5 text-ink-muted">Cada producto se cuenta una sola vez, según su estado operativo de mayor gravedad. El déficit proyectado tiene prioridad sobre los avisos de mínimo.</p>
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
