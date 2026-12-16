import Link from 'next/link';
import { enlaceConsulta, panelConsulta, PaginacionConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { MarcarAviso } from '@/app/components/inventario/Notificaciones';
import { fechaAviso, type Aviso } from '@/app/lib/inventario/avisos';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

export default async function Notificaciones({ searchParams }: {searchParams: Promise<Consulta>}) {
  await usuarioInventario(true);
  const { page } = await searchParams;
  const params = new URLSearchParams(typeof page === 'string' && /^[1-9]\d{0,8}$/.test(page) ? { page } : {});
  const avisos = await leerInventario<Pagina<Aviso>>(`${inventarioApi}/notificaciones`, params);
  return <main className={panelConsulta}>
    <h1 className="text-2xl font-bold">Buzón de notificaciones</h1>
    {avisos.pagination.total > 0 && <MarcarAviso id={null} todos />}
    {!avisos.data.length && <p>No hay notificaciones en esta página.</p>}
    {avisos.data.map((aviso) => <article key={aviso.id} className={`border rounded p-4 space-y-2 ${aviso.leida_en ? '' : 'bg-blue-50'}`}>
      <h2 className="font-semibold">{aviso.producto} · {aviso.evento === 'escalada' ? 'Escalada' : 'Apertura'} · {aviso.severidad}</h2>
      <p>{fechaAviso(aviso.creada_en)} · {aviso.leida_en ? `Leída el ${fechaAviso(aviso.leida_en)}` : 'Sin leer'}</p>
      <nav className="flex gap-4 flex-wrap">
        <Link className={enlaceConsulta} href={`/dashboard/inventario/incidencias?producto_id=${aviso.producto_id}#incidencia-${aviso.incidencia_id}`}>Consultar incidencia #{aviso.incidencia_id}</Link>
        <Link className={enlaceConsulta} href={`/dashboard/inventario/${aviso.producto_id}`}>Consultar producto</Link>
      </nav>
      {!aviso.leida_en && <MarcarAviso id={aviso.id} />}
    </article>)}
    <PaginacionConsulta params={params} pagination={avisos.pagination} />
  </main>;
}
