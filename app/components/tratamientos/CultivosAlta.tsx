'use client';

import { useState } from 'react';
import { buscarCultivosReceta } from '@/app/lib/aplicaciones/v2-acciones';
import { campo, etiqueta, secundario } from './Presentacion';

export type Opcion = { id: number; nombre: string };

export default function CultivosAlta({ tipos }: { tipos: Opcion[] }) {
  const [tipo, setTipo] = useState<Opcion>();
  const [cultivos, setCultivos] = useState<Opcion[]>([]);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState('');

  async function cambiarTipo(opcion?: Opcion) {
    setTipo(opcion);
    setCultivos([]);
    setError('');
    if (!opcion) return;
    setPendiente(true);
    try {
      const r = await buscarCultivosReceta(opcion.id);
      if (r.datos) setCultivos(r.datos);
      else setError(r.mensaje);
    } catch {
      setError('No se pudieron consultar los cultivos.');
    } finally { setPendiente(false); }
  }

  return <div className="space-y-4">
    <label className={etiqueta}>Nombre o descripción<textarea name="descripcion" className={campo} required rows={3} /></label>
    <label className={etiqueta}>Tipo de cultivo
      <select className={campo} required name="tipo" value={tipo?.id ?? ''} disabled={pendiente}
        onChange={(e) => cambiarTipo(tipos.find((t) => t.id === Number(e.target.value)))}>
        <option value="">Selecciona un tipo</option>
        {tipo && !tipos.some((t) => t.id === tipo.id) && <option value={tipo.id}>{tipo.nombre}</option>}
        {tipos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
      </select>
    </label>
    {tipo && <fieldset className="min-w-0 space-y-2 rounded-lg border border-outline-soft p-3 text-sm">
      <legend className="px-1 font-bold">Cultivos compatibles</legend>
      {pendiente ? <p role="status">Cargando cultivos…</p> : error ? <div role="alert">
        <p className="text-danger-700">{error}</p>
        <button type="button" className={secundario} onClick={() => cambiarTipo(tipo)}>Reintentar</button>
      </div> : !cultivos.length ? <p role="status">Este tipo no tiene cultivos disponibles.</p> :
        <div className="grid gap-2 sm:grid-cols-2">{cultivos.map((cultivo) => <label key={cultivo.id} className="flex min-h-10 items-center gap-2">
          <input type="checkbox" className="visual-focus size-5 shrink-0 accent-brand-900" name="cultivos" value={cultivo.id} />{cultivo.nombre}
        </label>)}</div>}
    </fieldset>}
  </div>;
}
