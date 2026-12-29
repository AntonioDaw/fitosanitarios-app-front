'use client';

import Link from 'next/link';
import { ArrowLeft, LandPlot, Pencil } from 'lucide-react';
import type { CambioEstado, Parcela } from '@/app/types';
import AccionTerritorio from './AccionTerritorio';

function UltimoCambio({ cambio }: { cambio: CambioEstado | null }) {
  if (!cambio) return null;
  const fecha = new Date(cambio.ocurrido_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
  return <p className="break-words text-sm text-ink-muted">
    Último cambio: {cambio.accion === 'desactivacion' ? 'Desactivación' : 'Reactivación'} · {cambio.motivo ?? 'Sin motivo'} · {cambio.actor.nombre} · <time dateTime={cambio.ocurrido_en}>{fecha}</time>
  </p>;
}

export default function ParcelaShow({ parcela, onDelete }: { parcela: Parcela; onDelete: () => void }) {
  return <main className="visual-system mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/parcelas" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4">
      <ArrowLeft aria-hidden="true" size={17} />Volver a parcelas
    </Link>

    <section aria-label="Resumen de parcela" className="space-y-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-xl bg-brand-900 p-4 text-white sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-lg border border-white/30 bg-white/10"><LandPlot aria-hidden="true" size={23} /></span>
          <h1 className="visual-heading min-w-0 break-words text-xl sm:text-2xl">{parcela.nombre}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/dashboard/parcelas/${parcela.id}/edit`} aria-label={`Editar ${parcela.nombre}`}
            className="visual-focus-dark inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-warning-100 text-warning-700"><Pencil aria-hidden="true" size={18} /></Link>
          <AccionTerritorio tipo="parcelas" id={parcela.id} accion={parcela.activo ? 'desactivar' : 'reactivar'} onConfirmed={onDelete} visual />
        </div>
      </div>

      <div className="visual-card grid gap-4 p-4 text-sm sm:grid-cols-3 sm:p-5">
        <p>Número de Parcela: <strong className="font-mono">{parcela.numero_parcela}</strong></p>
        <p>Superficie: <strong className="font-mono">{parcela.area ?? 'No disponible'}</strong></p>
        <p>Estado: <span className="visual-status" data-tone={parcela.activo ? 'success' : 'warning'}>{parcela.activo ? 'Activa' : 'Inactiva'}</span></p>
        {parcela.ultimo_cambio_estado && <div className="sm:col-span-3"><UltimoCambio cambio={parcela.ultimo_cambio_estado} /></div>}
      </div>
    </section>

    <section aria-labelledby="parcela-sectores" className="visual-card space-y-4 p-4 sm:p-6">
      <h2 id="parcela-sectores" className="visual-heading text-lg">Sectores ({parcela.sectors.length} {parcela.sectors.length === 1 ? 'Sector' : 'Sectores'})</h2>
      {parcela.sectors.length === 0 ? <p role="status" className="rounded-lg bg-surface-muted p-4 text-ink-muted">No hay sectores asociados a esta parcela.</p> :
        <ul className="grid gap-4 md:grid-cols-2">{parcela.sectors.map((sector) => <li key={sector.id} className="visual-card min-w-0 space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="visual-heading text-base">Sector {sector.numero_sector}</h3>
            <span className="visual-status" data-tone={sector.esta_plantado ? 'success' : 'neutral'}>{sector.esta_plantado ? 'Plantado' : 'Vacío'}</span>
          </div>
          <p className="text-sm">Disponibilidad: <strong>{sector.disponible ? 'Disponible' : sector.activo ? 'No disponible: parcela inactiva' : 'No disponible: sector inactivo'}</strong></p>
          <p className="break-words text-sm">Variedad actual: <strong>{sector.cultivo_ambiguo ? 'Datos ambiguos: varias variedades' : sector.cultivo_actual?.nombre ?? 'Sin plantar'}</strong></p>
          <UltimoCambio cambio={sector.ultimo_cambio_estado} />
          <div className="flex flex-wrap gap-2 border-t border-outline-soft pt-3">
            <AccionTerritorio tipo="sectores" id={sector.id} accion={sector.activo ? 'desactivar' : 'reactivar'} onConfirmed={onDelete} visual />
            {sector.disponible && sector.esta_plantado && !sector.cultivo_ambiguo &&
              <AccionTerritorio tipo="sectores" id={sector.id} accion="desplantar" onConfirmed={onDelete} visual />}
          </div>
        </li>)}</ul>}
    </section>
  </main>;
}
