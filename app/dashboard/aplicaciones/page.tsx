import Link from 'next/link';
import { enlaceConsulta, panelConsulta, PaginacionConsulta, parametrosConsulta, TablaConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { estadosAplicacion, type AplicacionV2 } from '@/app/lib/aplicaciones/v2-tipos';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import { z } from 'zod';

export default async function Aplicaciones({ searchParams }: { searchParams: Promise<Consulta> }) {
  const usuario = await usuarioInventario();
  const consulta = await searchParams;
  const estados = Object.entries(estadosAplicacion);
  const params = parametrosConsulta({ estado: consulta.estado, page: consulta.page }, [], estados);
  if (typeof consulta.tratamiento_id === 'string' && /^[1-9]\d{0,14}$/.test(consulta.tratamiento_id)) params.set('tratamiento_id', consulta.tratamiento_id);
  if (z.string().date().safeParse(consulta.fecha_realizacion).success) params.set('fecha_realizacion', String(consulta.fecha_realizacion));
  const pagina = await leerInventario<Pagina<AplicacionV2>>('/api/v2/aplicaciones', params);
  return <main className={panelConsulta}>
    <h1 className="text-2xl font-bold">Aplicaciones</h1>
    <nav className="flex flex-wrap gap-4">
      <Link className={enlaceConsulta} href="/dashboard/aplicaciones/nueva">Registrar aplicación</Link>
      {usuario.role === 'admin' && <Link className={enlaceConsulta} href="/dashboard/aplicaciones?estado=pendiente">Revisar pendientes de aprobación</Link>}
      <Link className={enlaceConsulta} href="/dashboard/aplicaciones/legado">Aplicaciones legadas</Link>
    </nav>
    <form className="flex flex-wrap gap-3 items-end">
      <label className="grid gap-1">Estado <select className="rounded border p-2" name="estado" defaultValue={params.get('estado') ?? ''}>
        <option value="">Todos</option>{estados.map(([key, estado]) => <option key={key} value={key}>{estado}</option>)}
      </select></label>
      <label className="grid gap-1">Fecha de realización <input className="rounded border p-2" type="date" name="fecha_realizacion" defaultValue={params.get('fecha_realizacion') ?? ''} /></label>
      <label className="grid gap-1">ID de tratamiento <input className="rounded border p-2" inputMode="numeric" name="tratamiento_id" defaultValue={params.get('tratamiento_id') ?? ''} /></label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white">Aplicar filtros</button>
    </form>
    <TablaConsulta columnas={['Aplicación', 'Realización', 'Registro', 'Responsable', 'Tratamiento y receta', 'Litros', 'Estado']} filas={pagina.data.map((a) => ({
      id:a.id, valores: [
        <Link key="aplicacion" href={`/dashboard/aplicaciones/${a.id}`} className={enlaceConsulta}>Ver #{a.id}</Link>, a.fecha_realizacion,
        new Date(a.registrada_en).toLocaleString('es-ES', {timeZone:'Europe/Madrid'}),
        String(a.autor_id) === usuario.id ? usuario.name : `Usuario #${a.autor_id}`,
        `Tratamiento #${a.tratamiento_id} · receta #${a.version_id}`, a.litros_totales, estadosAplicacion[a.estado],
      ],
    }))} />
    <PaginacionConsulta params={params} pagination={pagina.pagination} />
  </main>;
}
