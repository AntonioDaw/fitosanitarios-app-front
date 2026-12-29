'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { CambioEstado, Sector } from '@/app/types';
import type { EstadoTerritorio } from '@/app/lib/territorio/contratos';
import { useListNavigation } from '@/app/hooks/useListNavigation';
import AccionTerritorio from './AccionTerritorio';

function Cambio({ cambio }: { cambio: CambioEstado | null }) {
  if (!cambio) return <>Sin cambios registrados</>;
  return <>{cambio.accion === 'desactivacion' ? 'Desactivación' : 'Reactivación'} · {cambio.actor.nombre} · <time dateTime={cambio.ocurrido_en}>{new Date(cambio.ocurrido_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</time>{cambio.motivo && <> · Motivo: {cambio.motivo}</>}</>;
}

function Acciones({ sector, refresh, notice }: { sector: Sector; refresh: () => void; notice: (message: string) => void }) {
  return <div className="flex flex-wrap gap-2">
    <AccionTerritorio tipo="sectores" id={sector.id} accion={sector.activo ? 'desactivar' : 'reactivar'} onConfirmed={refresh} onNotice={notice} visual />
    {sector.disponible && sector.esta_plantado && !sector.cultivo_ambiguo && <AccionTerritorio tipo="sectores" id={sector.id} accion="desplantar" onConfirmed={refresh} onNotice={notice} visual />}
  </div>;
}

export default function ListaSectores({ sectores, page, pages, estado }: { sectores: Sector[]; page: number; pages: number; estado: EstadoTerritorio }) {
  const nav = useListNavigation('', estado);
  const [notice, setNotice] = useState('');
  function showNotice(message: string) {
    setNotice(message);
  }
  return <main className="visual-system mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
    <h1 className="sr-only">Sectores</h1>
    <Link href="/dashboard/parcelas" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a parcelas</Link>
    <section aria-label="Filtros de sectores" className="flex flex-wrap items-center gap-3">
      <label htmlFor="sectores-estado" className="text-sm font-bold">Estado</label>
      <select id="sectores-estado" aria-label="Estado de sectores" value={estado} onChange={(event) => nav.setEstado(event.target.value as EstadoTerritorio)} className="visual-focus min-h-10 rounded-lg border border-outline-soft bg-white px-3 text-ink">
        <option value="activos">Activos</option><option value="inactivos">Inactivos</option><option value="todos">Todos</option>
      </select>
    </section>
    {notice && <div className="visual-card flex flex-wrap items-start justify-between gap-3 p-4 text-sm text-warning-700">
      <p role="status" className="min-w-0 flex-1 break-words">{notice}</p>
      <button type="button" className="visual-focus rounded px-2 font-bold underline" onClick={() => setNotice('')}>Cerrar aviso</button>
    </div>}
    <section aria-label="Listado de sectores" className="visual-card min-w-0 overflow-hidden">
      {sectores.length === 0 ? <p role="status" className="p-8 text-center text-ink-muted">No hay sectores en este estado. Selecciona otro filtro.</p> : <ul className="grid gap-3 bg-canvas p-3 md:grid-cols-2">
        {sectores.map((sector) => <li key={sector.id} className="visual-card min-w-0 space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="visual-heading text-base">Sector {sector.numero_sector}</h2><span className="visual-status" data-tone={sector.activo ? 'success' : 'warning'}>{sector.activo ? 'Activo' : 'Inactivo'}</span></div>
          <p className="break-words text-sm">Parcela: <Link href={`/dashboard/parcelas/${sector.parcela_id}/mostrar`} className="visual-focus font-bold text-brand-900 underline underline-offset-4">{sector.parcela_nombre}</Link> · N.º {sector.numero_parcela}</p>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <p>Disponibilidad: <strong>{sector.disponible ? 'Disponible' : sector.activo ? 'No disponible: parcela inactiva' : 'No disponible: sector inactivo'}</strong></p>
            <p>Plantación: <strong>{sector.esta_plantado ? 'Plantado' : 'Vacío'}</strong></p>
          </div>
          <p className="break-words text-sm">Variedad actual: <strong>{sector.cultivo_ambiguo ? 'Datos ambiguos: varias variedades' : sector.cultivo_actual?.nombre ?? 'Sin plantar'}</strong></p>
          <p className="break-words border-t border-outline-soft pt-3 text-xs text-ink-muted">Último cambio: <Cambio cambio={sector.ultimo_cambio_estado} /></p>
          <div className="border-t border-outline-soft pt-3"><Acciones sector={sector} refresh={nav.refetch} notice={showNotice} /></div>
        </li>)}
      </ul>}
      <nav aria-label="Páginas de sectores" className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-soft bg-surface-muted px-4 py-3 text-sm sm:px-5">
        <button type="button" disabled={page <= 1} onClick={() => nav.setPage(page - 1)} className="visual-focus min-h-9 rounded-lg border border-outline-soft bg-white px-3 font-bold disabled:opacity-50">Anterior</button>
        <span className="text-center font-bold">Página {page} de {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => nav.setPage(page + 1)} className="visual-focus min-h-9 rounded-lg border border-outline-soft bg-white px-3 font-bold disabled:opacity-50">Siguiente</button>
      </nav>
    </section>
  </main>;
}
