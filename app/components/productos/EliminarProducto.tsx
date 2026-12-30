'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { deleteProducto } from '@/app/lib/api';

const incierto = 'No se pudo confirmar la eliminación. Comprueba el listado antes de volver a intentarlo.';

export default function EliminarProducto({ id, nombre }: { id: number; nombre: string }) {
  const router = useRouter();
  const titulo = useId();
  const descripcion = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState<{ mensaje: string; actualizar: boolean } | null>(null);

  useEffect(() => {
    if (error) cancelar.current?.focus();
  }, [error]);

  async function confirmar() {
    if (pendiente || error) return;
    setPendiente(true);
    try {
      const resultado = await deleteProducto(id);
      if (resultado.ok) {
        dialogo.current?.close('eliminado');
        document.getElementById('titulo-productos')?.focus();
        router.refresh();
        return;
      }
      setError({
        mensaje: !resultado.status || resultado.status >= 500 ? incierto : resultado.message,
        actualizar: resultado.status !== 409,
      });
    } catch {
      setError({ mensaje: incierto, actualizar: true });
    }
    setPendiente(false);
  }

  return <>
    <button ref={disparador} type="button" aria-label={`Eliminar producto ${nombre}`} disabled={pendiente} onClick={() => dialogo.current?.showModal()}
      className="visual-focus inline-flex min-h-10 items-center rounded-lg border border-danger-700 bg-white px-3 text-danger-700 hover:bg-danger-100">
      <Trash2 aria-hidden="true" size={18} />
    </button>
    <dialog ref={dialogo} aria-labelledby={titulo} aria-describedby={descripcion}
      onClose={(event) => {
        if (event.currentTarget.returnValue === 'eliminado') return;
        disparador.current?.focus();
        if (error) {
          setError(null);
          if (error.actualizar) router.refresh();
        }
      }}
      onCancel={(event) => { if (pendiente) event.preventDefault(); }}
      className="visual-system m-auto w-[min(90vw,28rem)] rounded-xl border border-outline-soft bg-white p-6 text-ink shadow-xl backdrop:bg-black/50">
      <h2 id={titulo} className="visual-heading text-xl">Confirmar cambio</h2>
      <p id={descripcion} className="mt-3 break-words">¿Eliminar el producto «{nombre}»?</p>
      {error && <p role="alert" className="mt-3 break-words text-danger-700">{error.mensaje}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button ref={cancelar} type="button" disabled={pendiente} onClick={() => dialogo.current?.close()}
          className="visual-focus min-h-11 rounded-lg border border-outline-soft px-4 font-bold text-ink disabled:opacity-50">{error ? 'Cerrar' : 'Cancelar'}</button>
        {!error && <button type="button" disabled={pendiente} onClick={confirmar}
          className="visual-focus min-h-11 rounded-lg bg-danger-700 px-4 font-bold text-white disabled:opacity-50">{pendiente ? 'Eliminando…' : 'Confirmar'}</button>}
      </div>
    </dialog>
  </>;
}
