'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { registrarOperacionInventario } from '@/app/lib/inventario/administracion';
import { diferenciaFisica, type TipoOperacion } from '@/app/lib/inventario/operaciones';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';
import { botonFormulario, MensajeFormulario } from './FormularioV2';

export default function OperacionSaldo({ tipo, id, fisico, version, unidad, producto, lote }: {
  tipo: TipoOperacion; id: number; fisico: string; version: number; unidad: string; producto: number; lote?: number;
}) {
  const router = useRouter();
  const clave = `inventario:revisar:${producto}`;
  const ocupado = useRef(false);
  const [listo, setListo] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const [recargando, recargar] = useTransition();
  const [verificar, setVerificar] = useState(false);
  const [resultado, setResultado] = useState<ResultadoFormulario | null>(null);
  const [recuento, setRecuento] = useState('');
  const [motivo, setMotivo] = useState('');
  const [coste, setCoste] = useState('');
  const [adquisicion, setAdquisicion] = useState('');
  const [origen, setOrigen] = useState('');
  const [modalidad, setModalidad] = useState('');
  const [saldo, setSaldo] = useState<{version:number; fisico:string}>();
  const vigente = saldo && saldo.version > version ? saldo : { version, fisico };
  const historial = `/dashboard/inventario/${producto}/historial/movimientos${lote ? `?lote_id=${lote}` : ''}`;
  const ajuste = tipo === 'ajuste';
  const parcial = tipo === 'baja_lote' && modalidad === 'parcial';
  const diferencia = ajuste ? diferenciaFisica(recuento, vigente.fisico) : null;
  const positiva = diferencia !== null && diferencia !== '0.000000' && !diferencia.startsWith('-');
  const cantidad = parcial ? recuento : vigente.fisico;
  const trasBaja = diferenciaFisica(vigente.fisico, cantidad);
  const valida = ajuste ? diferencia !== null && (!positiva || (origen === 'adquisicion' ? /^[1-9]\d*$/.test(adquisicion) : origen === 'coste' && diferenciaFisica(coste, '0') !== null))
    : (tipo === 'baja_producto' || !!modalidad) && trasBaja !== null && !trasBaja.startsWith('-') && diferenciaFisica(cantidad, '0') !== '0.000000';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try { setVerificar(sessionStorage.getItem(clave) === 'pendiente'); setListo(true); }
      catch { setResultado({ ok:false, mensaje:'El navegador no pudo habilitar la verificación de envíos.' }); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [clave]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (ocupado.current || recargando || verificar || !listo || !valida || !motivo.trim()) return;
    if (!window.confirm(ajuste ? `¿Confirmas un recuento físico de ${recuento} ${unidad}?` : `¿Confirmas la retirada de ${cantidad} ${unidad} del alcance indicado?`)) return;
    ocupado.current = true;
    setPendiente(true);
    try {
      sessionStorage.setItem(clave, 'pendiente');
      const datos = ajuste ? {
        tipo, motivo, saldo_version: vigente.version, existencia_fisica: recuento,
        ...(positiva && origen === 'adquisicion' ? { adquisicion_id: Number(adquisicion) } : positiva ? { coste_unitario: coste } : {}),
      } : { tipo, motivo, ...(parcial ? { cantidad } : {}) };
      const r = await registrarOperacionInventario(id, datos);
      setResultado(r);
      if (r.incierto) setVerificar(true);
      else sessionStorage.removeItem(clave);
      if (r.saldo) setSaldo(r.saldo);
      if (r.codigo === 'STOCK_FISICO_INSUFICIENTE') recargar(() => router.refresh());
      if (r.ok) {
        setMotivo(''); setRecuento(''); setSaldo(undefined);
        router.refresh();
      }
    } catch {
      setVerificar(true);
      setResultado({ ok:false, mensaje:'No se recibió confirmación. Verifica los movimientos antes de repetir.' });
    } finally { ocupado.current = false; setPendiente(false); }
  }
  return <form className="space-y-4" onSubmit={enviar}>
    <MensajeFormulario resultado={resultado} />
    {Object.values(resultado?.errores ?? {}).flat().map((error, i) => <p key={i} className="text-red-800">{error}</p>)}
    {resultado?.ok && <p>{resultado.operacionId === null ? 'Recuento sin diferencias ni movimientos.' : <Link className="underline" href={historial}>Consultar operación #{resultado.operacionId}</Link>}</p>}
    {verificar && <div className="rounded border border-amber-500 p-3 space-y-2">
      <p>La operación podría estar registrada. Comprueba el historial y el saldo actualizado antes de volver a enviar.</p>
      <Link href={historial} target="_blank" className="underline">Verificar movimientos</Link>
      <div className="flex flex-wrap gap-3"><button type="button" className={botonFormulario} onClick={() => {
        if (window.confirm('¿Has comprobado en el historial que esta operación no se registró?')) {
          sessionStorage.removeItem(clave); setVerificar(false); recargar(() => router.refresh());
        }
      }}>He comprobado que no se registró</button>
      <button type="button" className="underline" onClick={() => {
        if (window.confirm('¿Has localizado la operación en el historial?')) {
          sessionStorage.removeItem(clave);
          setVerificar(false); setMotivo(''); setRecuento(''); setCoste(''); setAdquisicion(''); setOrigen(''); setModalidad('');
          setSaldo(undefined); setResultado(null);
          recargar(() => router.refresh());
        }
      }}>La operación consta en el historial</button></div>
    </div>}
    <fieldset disabled={pendiente || recargando || verificar || !listo} className="space-y-3">
      <p>Saldo físico registrado <strong>{vigente.fisico} {unidad}</strong></p>
      {ajuste ? <>
        <label className="grid gap-1">Cantidad física encontrada <input required inputMode="decimal" className="border rounded p-2" value={recuento} onChange={(e) => setRecuento(e.target.value)} /></label>
        {diferencia !== null && <p>{positiva ? 'Ajuste positivo' : diferencia.startsWith('-') ? 'Ajuste negativo' : 'Sin diferencia'} · {diferencia} {unidad}</p>}
        {positiva && <>
          <label className="grid gap-1">Origen de la valoración <select className="border rounded p-2" value={origen} onChange={(e) => setOrigen(e.target.value)}>
            <option value="">Selecciona el origen</option><option value="adquisicion">Adquisición identificada</option><option value="coste">Coste unitario conocido</option>
          </select></label>
          {origen === 'adquisicion' && <>
            <Link target="_blank" className="underline" href={`/dashboard/inventario/${producto}/historial/adquisiciones?lote_id=${lote}`}>Consultar adquisiciones del lote</Link>
            <label className="grid gap-1">ID de adquisición <input inputMode="numeric" className="border rounded p-2" value={adquisicion} onChange={(e) => setAdquisicion(e.target.value)} /></label>
          </>}
          {origen === 'coste' && <label className="grid gap-1">Coste unitario (EUR/{unidad}) <input inputMode="decimal" className="border rounded p-2" value={coste} onChange={(e) => setCoste(e.target.value)} /></label>}
        </>}
      </> : <>
        {tipo === 'baja_lote' && <label className="grid gap-1">Modalidad de baja <select className="border rounded p-2" value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
          <option value="">Selecciona la modalidad</option><option value="parcial">Baja parcial</option><option value="completa">Baja completa del lote</option>
        </select></label>}
        {parcial && <label className="grid gap-1">Cantidad que se retira <input required inputMode="decimal" className="border rounded p-2" value={recuento} onChange={(e) => setRecuento(e.target.value)} /></label>}
        {(modalidad || tipo === 'baja_producto') && <p>Retirada prevista {cantidad || '—'} {unidad}. {parcial ? 'Saldo restante según la lectura mostrada: ' + (trasBaja ?? '—') : 'Se retirará todo el saldo físico vigente, incluido el caducado.'} Se conservará el historial.</p>}
      </>}
      <label className="grid gap-1">Motivo <textarea required maxLength={4000} className="border rounded p-2" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
      <button className={botonFormulario} disabled={!valida || !motivo.trim()}>{ajuste ? 'Confirmar ajuste' : 'Confirmar baja'}</button>
    </fieldset>
  </form>;
}
