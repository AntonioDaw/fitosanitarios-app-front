import { BadgeCheck, ChevronRight, History } from 'lucide-react';
import { z } from 'zod';
import { idDeRuta, PaginacionConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { accionesPagina, Cultivos, DatosReceta, Estado, fecha, pagina, panel, titulo, volver } from '@/app/components/tratamientos/Presentacion';
import Edicion from '@/app/components/tratamientos/Edicion';
import { paginaTratamientos, recetaLeida, tratamientoLeido } from '@/app/lib/aplicaciones/v2-esquemas';
import type { Receta, TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

/** Las dos lecturas pueden cruzarse con una publicación concurrente. */
async function detalle(id: number, query: URLSearchParams, reintentar = true): Promise<[TratamientoV2, Pagina<Receta>]> {
  const ruta = `/api/v2/tratamientos/${id}`;
  const [{ data }, historial] = await Promise.all([
    leerInventario<{ data: TratamientoV2 }>(ruta, undefined, z.object({ data: tratamientoLeido.refine((t) => t.id === id) })),
    leerInventario<Pagina<Receta>>(ruta + '/versiones', query, paginaTratamientos(recetaLeida)),
  ]);
  if (historial.pagination.current_page === 1 && historial.data[0]?.id !== data.receta.id) {
    if (reintentar) return detalle(id, query, false);
    throw new Error('El historial ha cambiado durante la consulta.');
  }
  return [data, historial];
}

export default async function DetalleTratamiento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  const id = idDeRuta((await params).id);
  const query = parametrosConsulta(await searchParams, []);
  const [tratamiento, historial] = await detalle(id, query);
  const { receta, estado, finalizado_en } = tratamiento;
  const activa = estado === 1;
  return <main className={pagina}>
    <header className="border-b border-outline-soft pb-3">
      {volver}
      <h1 tabIndex={-1} id="nombre-tratamiento" className={titulo + ' visual-focus whitespace-pre-wrap sm:border-l-4 sm:border-brand-900 sm:pl-3'}>
        {tratamiento.descripcion || `Tratamiento #${id}`}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-muted">
        <Estado estado={estado} />
        {finalizado_en && <span>Fin de vigencia · <time dateTime={finalizado_en}>{fecha(finalizado_en)}</time></span>}
        <p>Cultivos compatibles · <strong className="text-ink"><Cultivos cultivos={tratamiento.cultivos} /></strong></p>
      </div>
    </header>
    <section aria-labelledby="receta-actual" className={panel + ' bg-linear-to-br from-white via-white to-surface-muted sm:border-t-4 sm:border-t-brand-900'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="receta-actual" className="visual-heading flex items-center gap-2 text-base">
          <BadgeCheck aria-hidden className="hidden size-8 shrink-0 rounded-xl bg-brand-100 p-1.5 text-brand-900 sm:block" />
          {activa ? 'Receta vigente' : 'Última receta publicada'} · versión {receta.numero}
        </h2>
        <span className="visual-status" data-tone={activa ? 'success' : undefined}>{activa ? 'Vigente' : 'Última'}</span>
      </div>
      <DatosReceta receta={receta} />
    </section>
    {admin && <Edicion key={id} tratamiento={tratamiento} />}
    <section aria-labelledby="historial" className="space-y-2">
      <h2 id="historial" className="visual-heading mb-3 flex items-center gap-2"><History size={19} aria-hidden className="text-brand-900" />Historial de recetas</h2>
      {historial.data.length === 0 && <p role="status">No hay versiones en esta página.</p>}
      {historial.data.map((version) => {
        const actual = version.id === receta.id;
        return <details key={version.id} className="visual-card group">
          <summary className="visual-focus flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold sm:px-4">
            <ChevronRight className="shrink-0 text-brand-900 group-open:rotate-90" size={16} aria-hidden />
            <span className="min-w-0 flex-1">Versión {version.numero} · {fecha(version.vigente_desde)}</span>
            <span className="visual-status" data-tone={actual && activa ? 'success' : undefined}>{actual ? activa ? 'Vigente' : 'Última' : 'Histórica'}</span>
          </summary>
          <div className="px-4 pb-4"><DatosReceta receta={version} /></div>
        </details>;
      })}
      <div className={accionesPagina}><PaginacionConsulta params={query} pagination={historial.pagination} /></div>
    </section>
  </main>;
}
