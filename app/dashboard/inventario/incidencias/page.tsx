import Link from 'next/link';
import { enlaceConsulta, panelConsulta, PaginacionConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { fechaAviso, type Incidencia } from '@/app/lib/inventario/avisos';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import { diferenciaFisica } from '@/app/lib/inventario/operaciones';
import type { Pagina } from '@/app/lib/inventario/v2-types';

export default async function Incidencias({ searchParams }: {searchParams: Promise<Consulta>}) {
  await usuarioInventario(true);
  const query = await searchParams;
  const params = new URLSearchParams();
  if (typeof query.page === 'string' && /^[1-9]\d{0,8}$/.test(query.page)) params.set('page', query.page);
  if (typeof query.producto_id === 'string' && /^[1-9]\d{0,14}$/.test(query.producto_id)) params.set('producto_id', query.producto_id);
  if (query.estado === 'abierta' || query.estado === 'resuelta') params.set('estado', query.estado);
  if (query.severidad === 'aviso' || query.severidad === 'prioritaria') params.set('severidad', query.severidad);
  const r = await leerInventario<Pagina<Incidencia>>(`${inventarioApi}/incidencias`, params);
  return <main className={panelConsulta}>
    <h1 className="text-2xl font-bold">Incidencias de inventario</h1>
    <p>Laravel resuelve las incidencias cuando desaparece su causa. Leer un aviso no cambia el estado de la incidencia.</p>
    <form className="flex flex-wrap gap-3 items-end">
      <label className="grid gap-1">Estado <select name="estado" defaultValue={params.get('estado') ?? ''} className="rounded border p-2"><option value="">Todas</option><option value="abierta">Abiertas</option><option value="resuelta">Resueltas</option></select></label>
      <label className="grid gap-1">Gravedad <select name="severidad" defaultValue={params.get('severidad') ?? ''} className="rounded border p-2"><option value="">Todas</option><option value="aviso">Aviso</option><option value="prioritaria">Prioritaria</option></select></label>
      <label className="grid gap-1">ID de producto <input name="producto_id" inputMode="numeric" className="rounded border p-2" defaultValue={params.get('producto_id') ?? ''} /></label>
      <button className="bg-blue-700 rounded px-4 py-2 text-white">Filtrar incidencias</button>
    </form>
    {!r.data.length && <p>No hay incidencias para estos filtros.</p>}
    {r.data.map((i) => {
      const debajo = (valor: string | null) => i.stock_minimo !== null && valor !== null &&
        (valor.startsWith('-') || diferenciaFisica(valor, i.stock_minimo)?.startsWith('-'));
      const destino = `/dashboard/inventario/${i.producto_id}`;
      return <article id={`incidencia-${i.id}`} key={i.id} className="border rounded p-4 space-y-2">
        <h2 className={i.severidad === 'prioritaria' && !i.resuelta_en ? 'font-semibold text-red-800' : 'font-semibold'}>
          #{i.id} · <Link href={destino} className={enlaceConsulta}>{i.producto}</Link> · {i.resuelta_en ? 'Resuelta' : 'Abierta'} · {i.severidad === 'prioritaria' ? 'Prioritaria' : 'Aviso'}
        </h2>
        <p>Apertura {fechaAviso(i.abierta_en)} · Última evaluación {fechaAviso(i.evaluada_en)}{i.resuelta_en && ` · Resolución ${fechaAviso(i.resuelta_en)}`}</p>
        <p>Utilizable {i.stock_utilizable ?? '—'}{debajo(i.stock_utilizable) && ' (inferior al mínimo)'} · Proyección {i.stock_proyectado ?? '—'}{i.stock_proyectado?.startsWith('-') ? ' (negativa)' : debajo(i.stock_proyectado) ? ' (inferior al mínimo)' : ''} · Mínimo {i.stock_minimo ?? '—'}</p>
        <Link href={destino} className={enlaceConsulta}>Consultar lotes y operaciones del producto</Link>
      </article>;
    })}
    <PaginacionConsulta params={params} pagination={r.pagination} />
  </main>;
}
