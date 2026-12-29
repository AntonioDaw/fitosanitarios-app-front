'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Sprout } from 'lucide-react';
import { fetchCultivosTipos, fetchSectoresVacios, fetchTipos } from '@/app/lib/api';
import { plantarSectores } from '@/app/lib/territorio/acciones';
import type { Cultivo, Sector, Tipo } from '@/app/types';

const selectClass = 'visual-focus min-h-11 w-full min-w-0 rounded-lg border border-outline-soft bg-white px-3 py-2 text-ink disabled:bg-surface-muted disabled:text-ink-muted';

export default function PlantarSectores() {
  const [tipos, setTipos] = useState<Tipo[]>([]);
  const [cultivos, setCultivos] = useState<Cultivo[]>([]);
  const [sectores, setSectores] = useState<Sector[]>([]);
  const [tipoId, setTipoId] = useState<number>();
  const [cultivoId, setCultivoId] = useState<number>();
  const [parcelaId, setParcelaId] = useState<number>();
  const [seleccion, setSeleccion] = useState<number[]>([]);
  const [mensaje, setMensaje] = useState('');
  const [errorTipos, setErrorTipos] = useState(false);
  const [errorCultivos, setErrorCultivos] = useState(false);
  const [errorSectores, setErrorSectores] = useState(false);
  const [cargandoTipos, setCargandoTipos] = useState(true);
  const [cargandoCultivos, setCargandoCultivos] = useState(false);
  const [cargandoSectores, setCargandoSectores] = useState(true);
  const [pendiente, setPendiente] = useState(false);
  const envioActivo = useRef(false);

  const cargarTipos = useCallback(async () => {
    setCargandoTipos(true); setErrorTipos(false);
    try { setTipos(await fetchTipos()); }
    catch { setTipos([]); setErrorTipos(true); }
    finally { setCargandoTipos(false); }
  }, []);
  const cargarSectores = useCallback(async () => {
    setCargandoSectores(true); setErrorSectores(false);
    try {
      const nuevos = (await fetchSectoresVacios()).filter((sector) => sector.disponible && !sector.esta_plantado);
      setSectores(nuevos);
      setSeleccion((actual) => actual.filter((id) => nuevos.some((sector) => sector.id === id)));
      setParcelaId((actual) => actual && nuevos.some((sector) => sector.parcela_id === actual) ? actual : undefined);
    } catch { setErrorSectores(true); setSectores([]); setSeleccion([]); }
    finally { setCargandoSectores(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(() => { void cargarTipos(); void cargarSectores(); }); }, [cargarTipos, cargarSectores]);
  useEffect(() => {
    if (!tipoId) return;
    let active = true;
    void (async () => {
      setCargandoCultivos(true); setErrorCultivos(false);
      try { const response = await fetchCultivosTipos(tipoId); if (active) setCultivos(response); }
      catch { if (active) { setCultivos([]); setErrorCultivos(true); } }
      finally { if (active) setCargandoCultivos(false); }
    })();
    return () => { active = false; };
  }, [tipoId]);

  const parcelas = [...new Map(sectores.map((sector) => [sector.parcela_id, sector])).values()];
  const disponibles = sectores.filter((sector) => sector.parcela_id === parcelaId);
  const todos = disponibles.length > 0 && disponibles.every((sector) => seleccion.includes(sector.id));
  const listo = Boolean(cultivoId && parcelaId && seleccion.length > 0 && !errorTipos && !errorCultivos && !errorSectores && !cargandoSectores);

  async function enviar(event: React.FormEvent) {
    event.preventDefault();
    if (!listo || envioActivo.current || !cultivoId || !parcelaId) return;
    envioActivo.current = true; setPendiente(true); setMensaje('');
    try {
      const resultado = await plantarSectores({ cultivo_id: cultivoId, parcela_id: parcelaId, sector_ids: seleccion });
      setMensaje(resultado.mensaje);
      if (resultado.ok || resultado.actualizar) {
        setSeleccion([]);
        await cargarSectores();
      }
    } catch {
      setMensaje('No se recibió confirmación. Consulta el estado antes de repetir la operación.');
      setSeleccion([]);
      await cargarSectores();
    } finally { envioActivo.current = false; setPendiente(false); }
  }

  return <main className="visual-system mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/cultivos" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a cultivos</Link>
    <form onSubmit={(event) => void enviar(event)} className="visual-card min-w-0 space-y-5 p-4 sm:p-6">
      <header className="flex items-center gap-3 border-b border-outline-soft pb-4"><span className="visual-icon"><Sprout aria-hidden="true" size={20} /></span><div><p className="text-sm text-ink-muted">Cultivos</p><h1 className="visual-heading text-xl sm:text-2xl">Plantar sectores</h1></div></header>
      <div className="grid gap-2"><label htmlFor="plantar-tipo" className="text-sm font-bold">Tipo de cultivo</label>
        <select id="plantar-tipo" value={tipoId ?? ''} disabled={pendiente || cargandoTipos} onChange={(event) => { setTipoId(Number(event.target.value) || undefined); setCultivoId(undefined); setCultivos([]); setSeleccion([]); setMensaje(''); }} className={selectClass}>
          <option value="">{cargandoTipos ? 'Cargando tipos…' : 'Selecciona un tipo'}</option>{tipos.map((tipo) => <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
        </select>{errorTipos && <button type="button" onClick={() => void cargarTipos()} className="visual-focus justify-self-start text-sm font-bold text-danger-700 underline">No se pudieron consultar los tipos. Reintentar</button>}
      </div>
      <div className="grid gap-2"><label htmlFor="plantar-variedad" className="text-sm font-bold">Variedad</label>
        <select id="plantar-variedad" value={cultivoId ?? ''} disabled={pendiente || !tipoId || cargandoCultivos || errorCultivos} onChange={(event) => { setCultivoId(Number(event.target.value) || undefined); setSeleccion([]); setMensaje(''); }} className={selectClass}>
          <option value="">{cargandoCultivos ? 'Cargando variedades…' : 'Selecciona una variedad'}</option>{cultivos.map((cultivo) => <option key={cultivo.id} value={cultivo.id}>{cultivo.nombre}</option>)}
        </select>{errorCultivos && <p role="alert" className="text-sm text-danger-700">No se pudieron consultar las variedades. Cambia el tipo para reintentar.</p>}
        {tipoId && !cargandoCultivos && !errorCultivos && cultivos.length === 0 && <p role="status" className="text-sm text-ink-muted">Este tipo no tiene variedades.</p>}
      </div>
      <div className="grid gap-2"><label htmlFor="plantar-parcela" className="text-sm font-bold">Parcela con sectores vacíos disponibles</label>
        <select id="plantar-parcela" value={parcelaId ?? ''} disabled={pendiente || cargandoSectores || errorSectores || parcelas.length === 0} onChange={(event) => { setParcelaId(Number(event.target.value) || undefined); setSeleccion([]); setMensaje(''); }} className={selectClass}>
          <option value="">{cargandoSectores ? 'Cargando parcelas…' : 'Selecciona una parcela'}</option>{parcelas.map((parcela) => <option key={parcela.parcela_id} value={parcela.parcela_id}>{parcela.parcela_nombre} (#{parcela.numero_parcela})</option>)}
        </select>{errorSectores && <button type="button" onClick={() => void cargarSectores()} className="visual-focus justify-self-start text-sm font-bold text-danger-700 underline">No se pudieron consultar los sectores disponibles. Reintentar</button>}
        {!cargandoSectores && !errorSectores && parcelas.length === 0 && <p role="status" className="text-sm text-ink-muted">No hay sectores vacíos disponibles.</p>}
      </div>
      {parcelaId && <fieldset disabled={pendiente || cargandoSectores} className="min-w-0 space-y-3 rounded-xl border border-outline-soft bg-surface-muted p-3 sm:p-4">
        <legend className="px-2 text-sm font-bold">Sectores vacíos</legend>
        <label className="flex min-h-10 items-start gap-3 border-b border-outline-soft pb-3 text-sm font-bold"><input type="checkbox" checked={todos} onChange={(event) => setSeleccion(event.target.checked ? disponibles.map(({ id }) => id) : [])} className="visual-focus mt-1 size-4 shrink-0 accent-brand-900" /><span>Seleccionar todos los sectores vacíos disponibles</span></label>
        <div className="max-h-64 space-y-2 overflow-y-auto">{disponibles.map((sector) => <label key={sector.id} className="flex min-h-9 items-start gap-3 break-words text-sm"><input type="checkbox" checked={seleccion.includes(sector.id)} onChange={(event) => setSeleccion((actual) => event.target.checked ? [...actual, sector.id] : actual.filter((id) => id !== sector.id))} className="visual-focus mt-1 size-4 shrink-0 accent-brand-900" /><span>Sector {sector.numero_sector}</span></label>)}</div>
      </fieldset>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-soft pt-5"><p className="text-sm font-bold" role="status">{seleccion.length} {seleccion.length === 1 ? 'sector seleccionado' : 'sectores seleccionados'}</p>
        <button type="submit" disabled={!listo || pendiente} className="visual-focus min-h-11 w-full rounded-lg bg-brand-900 px-5 font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{pendiente ? 'Plantando…' : seleccion.length === 1 ? 'Plantar sector' : `Plantar ${seleccion.length} sectores`}</button></div>
      {mensaje && <p role="status" className="rounded-lg border border-outline-soft bg-surface-muted p-3 text-sm">{mensaje}</p>}
    </form>
  </main>;
}
