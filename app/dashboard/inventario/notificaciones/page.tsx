import Link from 'next/link';
import { cookies } from 'next/headers';
import { AlertCircle, ArrowLeft, ArrowRight, Bell, TriangleAlert } from 'lucide-react';
import { MarcarAviso } from '@/app/components/inventario/Notificaciones';
import { contarAvisos } from '@/app/lib/inventario/administracion';
import { fechaAviso, type Aviso } from '@/app/lib/inventario/avisos';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

const focus = 'visual-focus rounded-md';

export default async function Notificaciones({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await usuarioInventario(true);
  const falloE2E = process.env.E2E_NOTIFICATIONS_FAULTS === '1'
    ? (await cookies()).get('e2e_notifications_fault')?.value
    : undefined;
  if (falloE2E === 'query') throw new Error('Fallo aislado de consulta E2E.');
  const { page } = await searchParams;
  const params = new URLSearchParams(typeof page === 'string' && /^[1-9]\d{0,8}$/.test(page) ? { page } : {});
  const [avisos, pendientes] = await Promise.all([
    leerInventario<Pagina<Aviso>>(`${inventarioApi}/notificaciones`, params),
    falloE2E === 'count' ? Promise.resolve(null) : contarAvisos(),
  ]);
  const { current_page: actual, last_page: ultima, total } = avisos.pagination;
  const enlacePagina = (numero: number) => {
    const consulta = new URLSearchParams(params);
    consulta.set('page', String(numero));
    return `?${consulta}`;
  };

  return <main className="visual-system mx-auto max-w-[1120px] space-y-6 pb-10">
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-soft pb-5">
      <div className="space-y-2">
        <Link href="/dashboard/inventario" className={`${focus} inline-flex items-center gap-1 text-sm font-bold text-brand-900 hover:underline`}><ArrowLeft size={16} aria-hidden /> Inventario</Link>
        <h1 className="visual-heading flex flex-wrap items-center gap-3 text-2xl sm:text-3xl">Notificaciones
          {pendientes !== null && <span className="rounded-full bg-brand-100 px-3 py-1 text-sm text-brand-900" aria-label={`${pendientes} sin leer`}>{pendientes}</span>}
        </h1>
        <p className="text-sm text-ink-muted" role={pendientes === null ? 'status' : undefined}>
          {pendientes === null ? 'Contador de pendientes no disponible.' : `${pendientes} ${pendientes === 1 ? 'notificación pendiente' : 'notificaciones pendientes'} · ${total} en total`}
        </p>
      </div>
      {total > 0 && <MarcarAviso id={null} todos />}
    </header>

    {!avisos.data.length ? <section className="visual-card flex flex-col items-start gap-3 p-6 sm:p-8">
      <span className="visual-icon"><Bell size={20} aria-hidden /></span>
      <h2 className="visual-heading text-lg">{total === 0 ? 'No hay notificaciones' : 'No hay notificaciones en esta página'}</h2>
      <p className="text-sm text-ink-muted">{total === 0 ? 'Los avisos de inventario aparecerán aquí cuando se generen.' : 'Vuelve a una página anterior para consultar los avisos.'}</p>
    </section> : <section aria-label="Avisos de inventario" className="space-y-4">
      <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Avisos · {total} en total</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {avisos.data.map((aviso) => {
          const prioritaria = aviso.severidad === 'prioritaria';
          const sinLeer = !aviso.leida_en;
          return <article key={aviso.id} className={`visual-card min-w-0 overflow-hidden border-t-[3px] p-4 sm:p-5 ${prioritaria ? 'border-t-danger-700' : 'border-t-warning-700'} ${sinLeer ? '' : 'bg-surface-muted/60'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`visual-icon ${prioritaria ? 'border-danger-100 bg-danger-100 text-danger-700' : 'border-warning-100 bg-warning-100 text-warning-700'}`}>
                  {prioritaria ? <AlertCircle size={20} aria-hidden /> : <TriangleAlert size={20} aria-hidden />}
                </span>
                <span className="visual-status" data-tone={prioritaria ? 'danger' : 'warning'}>{prioritaria ? 'Prioritaria' : 'Aviso'}</span>
                <span className="visual-status">{sinLeer ? 'Sin leer' : 'Leída'}</span>
              </div>
              <time dateTime={aviso.creada_en} className="text-xs font-bold text-ink-muted">{fechaAviso(aviso.creada_en)}</time>
            </div>
            <div className="mt-4 space-y-2">
              <h2 className="visual-heading break-words text-lg">{aviso.evento === 'escalada' ? 'Escalada de incidencia' : 'Incidencia abierta'} · {aviso.producto}</h2>
              <p className="text-sm text-ink-muted">Incidencia #{aviso.incidencia_id} de inventario</p>
              {aviso.leida_en && <p className="text-xs text-ink-muted">Leída el {fechaAviso(aviso.leida_en)}</p>}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-outline-soft pt-4">
              <Link className={`${focus} inline-flex items-center gap-1 font-bold text-brand-900 hover:underline`} href={`/dashboard/inventario/incidencias?producto_id=${aviso.producto_id}#incidencia-${aviso.incidencia_id}`}>Consultar incidencia <ArrowRight size={16} aria-hidden /></Link>
              <Link className={`${focus} text-sm font-bold text-brand-900 hover:underline`} href={`/dashboard/inventario/${aviso.producto_id}`}>Consultar producto</Link>
              {sinLeer && <MarcarAviso id={aviso.id} />}
            </div>
          </article>;
        })}
      </div>
    </section>}
    <nav className="flex flex-wrap items-center gap-4 border-t border-outline-soft pt-4 text-sm" aria-label="Paginación">
      {actual > 1 && <Link className={`${focus} font-bold text-brand-900 hover:underline`} href={enlacePagina(actual - 1)}>Anterior</Link>}
      <span>Página {actual} de {ultima} · {total} resultados</span>
      {actual < ultima && <Link className={`${focus} font-bold text-brand-900 hover:underline`} href={enlacePagina(actual + 1)}>Siguiente</Link>}
    </nav>
  </main>;
}
