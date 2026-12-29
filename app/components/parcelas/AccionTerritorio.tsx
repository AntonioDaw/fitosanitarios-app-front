'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { cambiarEstadoTerritorio, desplantarSector } from '@/app/lib/territorio/acciones';

type Props = {
  tipo: 'parcelas' | 'sectores'; id: number; accion: 'desactivar' | 'reactivar' | 'desplantar';
  onConfirmed?: () => void;
  onNotice?: (message: string) => void;
  visual?: boolean;
};

export default function AccionTerritorio({ tipo, id, accion, onConfirmed, onNotice, visual = false }: Props) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [pendiente, setPendiente] = useState(false);
  const pendienteRef = useRef(false);
  const [mensaje, setMensaje] = useState('');
  const titulo = accion === 'desplantar' ? 'Desplantar' : accion === 'reactivar' ? 'Reactivar' : 'Desactivar';

  useEffect(() => { pendienteRef.current = pendiente; }, [pendiente]);

  useEffect(() => {
    if (!abierto) return;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !pendienteRef.current) {
        event.preventDefault();
        setAbierto(false);
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled)'));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [abierto]);

  async function confirmar() {
    if (pendiente) return;
    setPendiente(true);
    let resultado;
    try {
      resultado = accion === 'desplantar'
        ? await desplantarSector(id)
        : await cambiarEstadoTerritorio(tipo, id, accion === 'reactivar', motivo);
    } catch {
      resultado = { ok: false as const, mensaje: 'No se recibió confirmación. Consulta el estado antes de repetir la operación.', actualizar: true };
    }
    setPendiente(false);
    setMensaje(resultado.mensaje);
    if (resultado.ok) {
      setAbierto(false);
      setMotivo('');
      router.refresh();
      onConfirmed?.();
    } else if (resultado.actualizar) {
      onNotice?.(resultado.mensaje);
      setAbierto(false);
      router.refresh();
    }
  }

  return <div className="inline-block">
    <button ref={triggerRef} type="button" className={visual
      ? 'visual-focus min-h-10 rounded-lg border border-outline-soft bg-surface-muted px-3 text-sm font-bold text-ink hover:border-brand-900'
      : 'rounded bg-slate-700 px-3 py-2 text-white hover:bg-slate-800'} onClick={() => { setMensaje(''); setAbierto(true); }}>
      {titulo}
    </button>
    {abierto && <div role="dialog" aria-modal="true" aria-label={`${titulo} ${tipo === 'parcelas' ? 'parcela' : 'sector'}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div ref={dialogRef} className={visual ? 'visual-system w-full max-w-md space-y-4 rounded-xl border border-outline-soft bg-white p-5 text-ink shadow-xl' : 'w-full max-w-md space-y-4 rounded bg-white p-5 text-gray-900 shadow-xl'}>
        <h2 className="text-lg font-semibold">{titulo} {tipo === 'parcelas' ? 'parcela' : 'sector'}</h2>
        <p>{accion === 'desplantar' ? 'Se quitará la variedad actual de este sector. Las aplicaciones registradas conservarán su variedad histórica.'
          : accion === 'desactivar' ? 'La entidad dejará de estar disponible para nuevas operaciones. Sus aplicaciones y cultivos vinculados permanecerán.'
            : 'La entidad volverá a estar activa. La disponibilidad de cada sector dependerá también de su propio estado.'}</p>
        {accion !== 'desplantar' && <label className="grid gap-1">Motivo {accion === 'desactivar' ? '(obligatorio)' : '(opcional)'}
          <textarea value={motivo} maxLength={4000} onChange={(event) => setMotivo(event.target.value)} className={visual ? 'visual-focus w-full rounded-lg border border-outline-soft p-2' : 'w-full rounded border p-2'} />
        </label>}
        {mensaje && <p role="alert" className="text-red-700">{mensaje}</p>}
        <div className="flex justify-end gap-2">
          <button ref={cancelRef} type="button" disabled={pendiente} onClick={() => setAbierto(false)} className={visual ? 'visual-focus min-h-10 rounded-lg border border-outline-soft px-3 py-2' : 'rounded border px-3 py-2'}>Cancelar</button>
          <button type="button" disabled={pendiente || (accion === 'desactivar' && !motivo.trim())} onClick={() => void confirmar()} className={visual ? 'visual-focus min-h-10 rounded-lg bg-brand-900 px-3 py-2 font-bold text-white disabled:opacity-50' : 'rounded bg-blue-700 px-3 py-2 text-white disabled:opacity-50'}>Confirmar {titulo.toLowerCase()}</button>
        </div>
      </div>
    </div>}
    {!abierto && mensaje && !onNotice && <span role="status" className="ml-2 text-sm">{mensaje}</span>}
  </div>;
}
