'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Sector } from '@/app/types';
import { territoryHref } from '@/app/lib/catalogo/list-query';
import type { EstadoTerritorio } from '@/app/lib/territorio/contratos';
import AccionTerritorio from './AccionTerritorio';

export default function ListaSectores({ sectores, page, pages, estado }: {
  sectores: Sector[]; page: number; pages: number; estado: EstadoTerritorio;
}) {
  const router = useRouter();
  const navegar = (pagina: number, filtro = estado) => router.push(territoryHref('/dashboard/sectores', '', pagina, filtro));
  return <div className="space-y-4">
    <label>Estado <select aria-label="Estado de sectores" value={estado} onChange={(e) => navegar(1, e.target.value as EstadoTerritorio)} className="rounded border p-2">
      <option value="activos">Activos</option><option value="inactivos">Inactivos</option><option value="todos">Todos</option>
    </select></label>
    {sectores.length === 0 && <p>No hay sectores en este estado.</p>}
    <ul className="grid gap-3 md:grid-cols-2">{sectores.map((sector) => <li key={sector.id} className="space-y-2 rounded border p-4">
      <h2 className="font-semibold">Sector {sector.numero_sector} · <Link href={`/dashboard/parcelas/${sector.parcela_id}/mostrar`} className="underline">{sector.parcela_nombre}</Link></h2>
      <p>{sector.disponible ? 'Disponible' : sector.activo ? 'No disponible: parcela inactiva' : 'Sector inactivo'} · {sector.esta_plantado ? 'Plantado' : 'Vacío'}</p>
      <p>Variedad actual: {sector.cultivo_ambiguo ? 'Datos ambiguos' : sector.cultivo_actual?.nombre ?? 'Sin plantar'}</p>
      {sector.ultimo_cambio_estado && <p className="text-sm">Último cambio: {sector.ultimo_cambio_estado.accion} · {sector.ultimo_cambio_estado.motivo ?? 'Sin motivo'} · {sector.ultimo_cambio_estado.actor.nombre} · {new Date(sector.ultimo_cambio_estado.ocurrido_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</p>}
      <div className="flex flex-wrap gap-2">
        <AccionTerritorio tipo="sectores" id={sector.id} accion={sector.activo ? 'desactivar' : 'reactivar'} />
        {sector.disponible && sector.esta_plantado && !sector.cultivo_ambiguo && <AccionTerritorio tipo="sectores" id={sector.id} accion="desplantar" />}
      </div>
    </li>)}</ul>
    <nav aria-label="Páginas de sectores" className="flex items-center gap-3">
      <button disabled={page <= 1} onClick={() => navegar(page - 1)} className="rounded border px-3 py-2 disabled:opacity-50">Anterior</button>
      <span>Página {page} de {pages}</span>
      <button disabled={page >= pages} onClick={() => navegar(page + 1)} className="rounded border px-3 py-2 disabled:opacity-50">Siguiente</button>
    </nav>
  </div>;
}
