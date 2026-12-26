'use client';

import { useEffect, useState } from 'react';
import { fetchCultivosTipos, fetchSectoresVacios, fetchTipos } from '@/app/lib/api';
import { plantarSectores } from '@/app/lib/territorio/acciones';
import type { Cultivo, Sector, Tipo } from '@/app/types';

export default function PlantarSectores() {
  const [tipos, setTipos] = useState<Tipo[]>([]);
  const [cultivos, setCultivos] = useState<Cultivo[]>([]);
  const [sectores, setSectores] = useState<Sector[]>([]);
  const [tipoId, setTipoId] = useState<number>();
  const [cultivoId, setCultivoId] = useState<number>();
  const [parcelaId, setParcelaId] = useState<number>();
  const [seleccion, setSeleccion] = useState<number[]>([]);
  const [mensaje, setMensaje] = useState('');
  const [pendiente, setPendiente] = useState(false);

  async function cargarSectores() {
    try { setSectores(await fetchSectoresVacios()); }
    catch { setSectores([]); setMensaje('No se pudieron consultar los sectores disponibles.'); }
  }
  useEffect(() => {
    void fetchTipos().then(setTipos).catch(() => setMensaje('No se pudieron consultar los tipos de cultivo.'));
    void fetchSectoresVacios().then(setSectores).catch(() => setMensaje('No se pudieron consultar los sectores disponibles.'));
  }, []);
  useEffect(() => {
    if (!tipoId) return;
    void fetchCultivosTipos(tipoId).then(setCultivos).catch(() => setMensaje('No se pudieron consultar las variedades.'));
  }, [tipoId]);

  const parcelas = [...new Map(sectores.map((sector) => [sector.parcela_id, sector])).values()];
  const disponibles = sectores.filter((sector) => sector.parcela_id === parcelaId && sector.disponible && !sector.esta_plantado);
  const todos = disponibles.length > 0 && disponibles.every((sector) => seleccion.includes(sector.id));

  async function enviar(event: React.FormEvent) {
    event.preventDefault();
    if (!cultivoId || !parcelaId || seleccion.length === 0 || pendiente) return;
    setPendiente(true);
    setMensaje('');
    const resultado = await plantarSectores({ cultivo_id: cultivoId, parcela_id: parcelaId, sector_ids: seleccion });
    setPendiente(false);
    setMensaje(resultado.mensaje);
    if (resultado.ok || resultado.actualizar) {
      setSeleccion([]);
      await cargarSectores();
    }
  }

  return <main className="mx-auto max-w-xl p-4">
    <form onSubmit={(event) => void enviar(event)} className="space-y-5 rounded-xl border bg-green-50 p-6 shadow">
      <h1 className="text-2xl font-bold">Plantar sectores</h1>
      <label className="grid gap-1">Tipo de cultivo
        <select value={tipoId ?? ''} onChange={(e) => { setTipoId(Number(e.target.value) || undefined); setCultivoId(undefined); setCultivos([]); }} className="rounded border p-2">
          <option value="">Selecciona un tipo</option>{tipos.map((tipo) => <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
        </select>
      </label>
      <label className="grid gap-1">Variedad
        <select value={cultivoId ?? ''} disabled={!tipoId} onChange={(e) => setCultivoId(Number(e.target.value) || undefined)} className="rounded border p-2">
          <option value="">Selecciona una variedad</option>{cultivos.map((cultivo) => <option key={cultivo.id} value={cultivo.id}>{cultivo.nombre}</option>)}
        </select>
      </label>
      <label className="grid gap-1">Parcela con sectores vacíos disponibles
        <select value={parcelaId ?? ''} onChange={(e) => { setParcelaId(Number(e.target.value) || undefined); setSeleccion([]); }} className="rounded border p-2">
          <option value="">Selecciona una parcela</option>{parcelas.map((parcela) => <option key={parcela.parcela_id} value={parcela.parcela_id}>{parcela.parcela_nombre} (#{parcela.numero_parcela})</option>)}
        </select>
      </label>
      {parcelaId && <fieldset className="space-y-2 rounded border p-3">
        <legend>Sectores vacíos</legend>
        <label className="flex gap-2"><input type="checkbox" checked={todos} onChange={(e) => setSeleccion(e.target.checked ? disponibles.map(({ id }) => id) : [])} /> Seleccionar todos los sectores vacíos disponibles</label>
        {disponibles.map((sector) => <label key={sector.id} className="flex gap-2"><input type="checkbox" checked={seleccion.includes(sector.id)} onChange={(e) => setSeleccion(e.target.checked ? [...seleccion, sector.id] : seleccion.filter((id) => id !== sector.id))} /> Sector {sector.numero_sector}</label>)}
      </fieldset>}
      <button type="submit" disabled={pendiente || !cultivoId || !parcelaId || seleccion.length === 0} className="rounded bg-green-700 px-4 py-2 text-white disabled:opacity-50">Plantar {seleccion.length === 1 ? 'sector' : `${seleccion.length} sectores`}</button>
      {mensaje && <p role="status">{mensaje}</p>}
    </form>
  </main>;
}
