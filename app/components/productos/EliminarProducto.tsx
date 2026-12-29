'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteProducto } from '@/app/lib/api';

export default function EliminarProducto({ id }: { id: number }) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const [pendiente, setPendiente] = useState(false);

  async function confirmar() {
    if (pendiente) return;
    setPendiente(true);
    try {
      const resultado = await deleteProducto(id);
      if (resultado.ok) {
        dialogo.current?.close();
        router.refresh();
      } else {
        toast.error(resultado.message);
      }
    } catch {
      toast.error('No se pudo confirmar la baja. Comprueba la conexión e inténtalo de nuevo.');
    } finally {
      setPendiente(false);
    }
  }

  return <>
    <button ref={disparador} type="button" aria-label="Eliminar producto" onClick={() => dialogo.current?.showModal()}
      className="visual-focus inline-flex min-h-10 items-center rounded-lg border border-danger-700 bg-white px-3 text-danger-700 hover:bg-danger-100">
      <Trash2 aria-hidden="true" size={18} />
    </button>
    <dialog ref={dialogo} aria-labelledby={`baja-producto-${id}`} onClose={() => disparador.current?.focus()}
      onCancel={(event) => { if (pendiente) event.preventDefault(); }}
      className="visual-system m-auto w-[min(90vw,28rem)] rounded-xl border border-outline-soft bg-white p-6 text-ink shadow-xl backdrop:bg-black/50">
      <h2 id={`baja-producto-${id}`} className="visual-heading text-xl">Confirmar cambio</h2>
      <p className="mt-3">¿Estás seguro de que deseas eliminar el registro?</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" disabled={pendiente} onClick={() => dialogo.current?.close()}
          className="visual-focus min-h-11 rounded-lg border border-outline-soft px-4 font-bold text-ink disabled:opacity-50">Cancelar</button>
        <button type="button" disabled={pendiente} onClick={confirmar}
          className="visual-focus min-h-11 rounded-lg bg-danger-700 px-4 font-bold text-white disabled:opacity-50">{pendiente ? 'Eliminando…' : 'Confirmar'}</button>
      </div>
    </dialog>
  </>;
}
