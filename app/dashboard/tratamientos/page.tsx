import Link from 'next/link';
import { cookies } from 'next/headers';
import { Plus, ShieldCheck } from 'lucide-react';
import { PaginacionConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { Estado, Cultivos, campo, etiqueta, pagina, primario, secundario, accionesPagina } from '@/app/components/tratamientos/Presentacion';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import { paginaTratamientos, tratamientoLeido } from '@/app/lib/aplicaciones/v2-esquemas';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import type { TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';

function Nombre({ tratamiento }: { tratamiento: TratamientoV2 }) {
  return <Link className="visual-focus font-bold whitespace-pre-wrap text-brand-900 underline underline-offset-4"
    href={`/dashboard/tratamientos/${tratamiento.id}`}>{tratamiento.descripcion || `Tratamiento #${tratamiento.id}`}</Link>;
}

export default async function Tratamientos({ searchParams }: { searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  if (process.env.E2E_PARCELAS_FAULTS === '1') {
    const fallo = (await cookies()).get('e2e_tratamientos_fault')?.value;
    if (fallo === 'query') throw new Error('Fallo de consulta E2E de tratamientos');
    if (fallo === 'loading') await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const params = parametrosConsulta(await searchParams, [], [['1', 'Activo'], ['2', 'Finalizado']]);
  const { data, pagination } = await leerInventario<Pagina<TratamientoV2>>('/api/v2/tratamientos', params, paginaTratamientos(tratamientoLeido));
  return <main className={pagina + ' @container'}>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="visual-heading text-2xl sm:text-3xl">Tratamientos</h1>
        <p className="mt-1 text-sm text-ink-muted">Consulta los cultivos compatibles y las versiones de cada receta.</p></div>
      {admin && <Link href="/dashboard/tratamientos/nuevo" className={primario}><Plus size={18} aria-hidden />Nuevo tratamiento</Link>}
    </header>
    <form aria-label="Filtrar tratamientos" className="visual-card grid min-w-0 items-end gap-4 p-4 @lg:grid-cols-[minmax(0,1fr)_auto_auto]">
      <label className={etiqueta}>Buscar<input type="search" name="search" defaultValue={params.get('search') ?? ''} maxLength={255} placeholder="Nombre o descripción" className={campo} /></label>
      <label className={etiqueta}>Estado<select name="estado" defaultValue={params.get('estado') ?? ''} className={campo}>
        <option value="">Todos</option><option value="1">Activos</option><option value="2">Finalizados</option>
      </select></label>
      <button className={secundario}>Aplicar filtros</button>
    </form>
    <section aria-label="Listado de tratamientos" className="visual-card min-w-0 overflow-hidden">
      {!data.length ? <p role="status" className="p-6 text-center text-ink-muted">No hay tratamientos para esta consulta.</p> : <>
        <table className="hidden w-full table-fixed text-left text-sm xl:@min-[52rem]:table">
          <thead className="bg-surface-muted text-xs tracking-wide text-ink-muted uppercase"><tr>
            <th scope="col" className="w-[36%] p-4">Tratamiento</th><th scope="col" className="w-[18%] p-4">Estado</th>
            <th scope="col" className="p-4">Cultivos compatibles</th><th scope="col" className="w-[16%] p-4">Receta</th>
          </tr></thead>
          <tbody>{data.map((t) => <tr key={t.id} className="border-t border-outline-soft align-top">
            <td className="p-4"><Nombre tratamiento={t} /></td><td className="p-4"><Estado estado={t.estado} /></td>
            <td className="p-4"><Cultivos cultivos={t.cultivos} /></td><td className="p-4">Versión {t.receta.numero}</td>
          </tr>)}</tbody>
        </table>
        <ul className="space-y-3 bg-canvas p-3 xl:@min-[52rem]:hidden">{data.map((t) => <li key={t.id} className="visual-card space-y-3 p-4">
          <h2 className="visual-heading flex items-start gap-2"><ShieldCheck aria-hidden size={20} className="shrink-0 text-brand-900" /><Nombre tratamiento={t} /></h2>
          <p className="text-sm"><span className="text-ink-muted">Cultivos compatibles · </span><Cultivos cultivos={t.cultivos} /></p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><Estado estado={t.estado} />Versión {t.receta.numero}</div>
        </li>)}</ul>
      </>}
      <div className={accionesPagina + ' border-t border-outline-soft bg-surface-muted px-4 py-1'}><PaginacionConsulta params={params} pagination={pagination} /></div>
    </section>
  </main>;
}
