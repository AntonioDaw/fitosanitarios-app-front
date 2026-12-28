import Link from 'next/link';
import { auth } from '@/auth';
import { fetchTableData, fetchTipos } from '@/app/lib/api';
import { contarAvisos } from '@/app/lib/inventario/administracion';
import { leerInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import { sectorDistribution } from '@/app/lib/dashboard-distribution';
import CultivoEmblem from '@/app/components/CultivoEmblem';
import SectoresTable from '@/app/components/SectoresTable';
import { Bell, ChartPie, CircleAlert, ClipboardCheck, ClipboardList, Droplet, Info, TrendingDown } from 'lucide-react';

const indicadores = [
  { nombre: 'Aplicaciones pendientes', ruta: '/aplicaciones?estado=pendiente', api: '/aplicaciones?estado=pendiente', icono: Droplet, estado: 'Pendientes' },
  { nombre: 'Stock actual bajo mínimo, sin déficit proyectado', ruta: '/inventario?estado=bajo_minimo_actual', api: '/inventario?estado=bajo_minimo_actual', icono: ClipboardCheck, estado: 'Advertencia' },
  { nombre: 'Proyección bajo mínimo, sin déficit', ruta: '/inventario?estado=bajo_minimo_proyectado', api: '/inventario?estado=bajo_minimo_proyectado', icono: TrendingDown, estado: 'Preventivo' },
  { nombre: 'Proyección negativa, prioridad máxima', ruta: '/inventario?estado=deficit_proyectado', api: '/inventario?estado=deficit_proyectado', icono: CircleAlert, estado: 'Crítico' },
  { nombre: 'Incidencias abiertas', ruta: '/inventario/incidencias?estado=abierta', api: '/inventario/incidencias?estado=abierta', icono: ClipboardList, estado: 'Incidencias' },
] as const;

const chartColors = ['#115231', '#77c99a', '#945600', '#4978a1', '#a54864', '#668344', '#785ca3', '#ae6740'];
type Cultivo = Awaited<ReturnType<typeof fetchTipos>>[number];
type Sectores = Awaited<ReturnType<typeof fetchTableData>>;
type Grupo = { cultivo: Cultivo; sectores: Sectores | null };

function Chart({ grupos }: { grupos: Grupo[] }) {
  const distribution = sectorDistribution(grupos.map(({ cultivo, sectores }) => ({ id: cultivo.id, name: cultivo.nombre, count: sectores?.length ?? null })));
  const total = distribution?.total ?? 0;
  const segments = distribution?.items.flatMap((item, index) => item.count ? [`${chartColors[index % chartColors.length]} ${item.start}% ${item.end}%`] : []) ?? [];

  return <section className="visual-card min-w-0 overflow-hidden" aria-labelledby="distribution-title">
    <div className="flex items-center gap-3 border-b border-outline-soft px-4 py-4 sm:px-5">
      <span className="visual-icon" aria-hidden="true"><ChartPie size={20} /></span>
      <div className="min-w-0">
        <h3 id="distribution-title" className="visual-heading [overflow-wrap:anywhere]">Distribución por tipo de cultivo</h3>
        <p className="text-sm text-ink-muted">Número de sectores por tipo</p>
      </div>
    </div>
    {!distribution ? <p role="status" className="px-5 py-8 text-sm text-ink-muted">No se pudo completar la distribución. El detalle disponible aparece a continuación.</p>
      : grupos.length === 0 ? <p className="px-5 py-8 text-sm text-ink-muted">No hay tipos de cultivo para mostrar.</p>
        : <div className="p-5">
          <div className="mx-auto flex size-44 items-center justify-center rounded-full" style={{ background: total ? `conic-gradient(${segments.join(', ')})` : 'var(--color-surface-muted)' }} aria-hidden="true">
            <div className="flex size-28 flex-col items-center justify-center rounded-full bg-white text-center shadow-sm">
              <strong className="visual-heading text-3xl tabular-nums">{total}</strong>
              <span className="px-2 text-xs text-ink-muted">{total === 1 ? 'sector por tipo' : 'sectores por tipo'}</span>
            </div>
          </div>
          {total === 0 && <p className="mt-4 text-center text-sm text-ink-muted">Todavía no hay sectores asociados a estos tipos.</p>}
          <ul className="mt-6 space-y-2" aria-label="Sectores por tipo de cultivo">
            {distribution.items.map((item, index) => <li key={item.id} className="flex min-w-0 items-center gap-2 rounded-lg bg-surface-muted px-3 py-2 text-sm">
              <span className="size-3 flex-none rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} aria-hidden="true" />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.name}</span>
              <strong className="tabular-nums">{item.count}</strong>
              <span className="text-ink-muted tabular-nums">({item.percent} %)</span>
            </li>)}
          </ul>
          <p className="mt-4 text-xs leading-5 text-ink-muted">Un sector asociado a varios tipos figura en cada tipo correspondiente.</p>
        </div>}
  </section>;
}

export default async function Dashboard() {
  const admin = (await auth())?.user.role === 'admin';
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
  const grupos: Grupo[] = await Promise.all(cultivos.map(async (cultivo) => {
    try { return { cultivo, sectores: await fetchTableData(cultivo.id) }; }
    catch { return { cultivo, sectores: null }; }
  }));

  return <main className="visual-system max-w-[1400px] space-y-6">
    {admin && <section aria-labelledby="summary-title" className="space-y-4">
      <h1 id="summary-title" className="visual-heading text-xl sm:text-2xl">Resumen de inventario y aplicaciones</h1>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[...resumen, { nombre: 'Notificaciones sin leer', ruta: '/inventario/notificaciones', total: avisos, icono: Bell, estado: 'Requiere lectura' }].map((i) => {
          const Icono = i.icono;
          const hayPendientes = i.total !== null && i.total > 0;
          const tono = i.total === null ? undefined : hayPendientes ? (i.estado === 'Crítico' ? 'danger' : 'warning') : 'success';
          const estado = i.total === null ? 'No disponible' : hayPendientes ? i.estado : 'Al día';
          return <Link key={i.nombre} className="visual-card visual-focus flex min-h-32 min-w-0 flex-col justify-between gap-3 p-4 transition-colors hover:bg-surface-muted" href={`/dashboard${i.ruta}`}>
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
      <p className="visual-card flex gap-2 px-4 py-3 text-sm leading-5 text-ink-muted"><Info size={18} className="mt-0.5 flex-none text-brand-900" aria-hidden="true" /><span>Cada producto se cuenta una sola vez, según su estado operativo de mayor gravedad. El déficit proyectado tiene prioridad sobre los avisos de mínimo.</span></p>
    </section>}

    <section aria-labelledby="crops-title" className="space-y-4">
      {admin ? <h2 id="crops-title" className="visual-heading text-xl sm:text-2xl">Cultivos y sectores</h2>
        : <h1 id="crops-title" className="visual-heading text-xl sm:text-2xl">Cultivos y sectores</h1>}
      <p className="text-sm text-ink-muted">Se muestran hasta diez tipos de cultivo con todas sus parcelas y sectores.</p>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(18rem,2fr)_minmax(0,3fr)]">
        <Chart grupos={grupos} />
        <section className="visual-card min-w-0 overflow-hidden" aria-labelledby="detail-title">
          <div className="border-b border-outline-soft px-4 py-4 sm:px-5"><h3 id="detail-title" className="visual-heading">Detalle de parcelas y sectores</h3></div>
          {grupos.length === 0 ? <p className="px-5 py-8 text-sm text-ink-muted">No hay cultivos registrados.</p> :
            <div className="divide-y divide-outline-soft">{grupos.map(({ cultivo, sectores }) => <section key={cultivo.id} className="min-w-0 p-4 sm:p-5" aria-labelledby={`crop-${cultivo.id}`}>
              <div className="mb-3 flex min-w-0 items-center gap-3">
                <CultivoEmblem src={cultivo.icono_url} name={cultivo.nombre} />
                <h4 id={`crop-${cultivo.id}`} className="visual-heading min-w-0 flex-1 [overflow-wrap:anywhere]">{cultivo.nombre}</h4>
                {sectores && <span className="visual-status flex-none">{sectores.length} {sectores.length === 1 ? 'sector' : 'sectores'}</span>}
              </div>
              {sectores === null ? <p role="status" className="text-sm text-ink-muted">No se pudieron cargar los sectores de este tipo.</p> : <SectoresTable sectores={sectores} />}
            </section>)}</div>}
        </section>
      </div>
    </section>
  </main>;
}
