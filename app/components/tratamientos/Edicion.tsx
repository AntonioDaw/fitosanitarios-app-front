'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ChevronDown, CircleCheckBig, CirclePlus, FilePenLine, Save } from 'lucide-react';
import { editarDescripcionV2, finalizarTratamientoV2 } from '@/app/lib/aplicaciones/v2-acciones';
import type { TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';
import Aviso, { incierto } from './Aviso';
import RecetaFormV2 from './RecetaFormV2';
import { campo, etiqueta, panel, primario, secundario } from './Presentacion';

function Finalizar({ id, descripcion }: Pick<TratamientoV2, 'id' | 'descripcion'>) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState<ResultadoFormulario | null>(null);

  async function confirmar() {
    if (pendiente || error) return;
    setPendiente(true);
    const resultado = await finalizarTratamientoV2(id).catch(() => incierto);
    if (resultado.ok) {
      dialogo.current?.close('finalizado');
      document.getElementById('nombre-tratamiento')?.focus();
    } else {
      setError(resultado);
      setPendiente(false);
    }
  }

  return <div className="border-t border-outline-soft pt-3">
    <button ref={disparador} type="button" className={secundario + ' w-full sm:w-fit'} disabled={pendiente || !!error}
      onClick={() => dialogo.current?.showModal()}><CircleCheckBig size={18} aria-hidden />Finalizar tratamiento</button>
    <dialog ref={dialogo} aria-labelledby="titulo-fin" aria-describedby="efecto-fin"
      className="visual-system m-auto w-[min(90vw,28rem)] space-y-4 rounded-xl border border-outline-soft bg-white p-5 shadow-xl backdrop:bg-black/50"
      onCancel={(event) => { if (pendiente) event.preventDefault(); }}
      onClose={(event) => {
        if (event.currentTarget.returnValue === 'finalizado') return;
        if (error) window.location.reload();
        else disparador.current?.focus();
      }}>
      <h2 id="titulo-fin" className="visual-heading text-xl">¿Finalizar el tratamiento ahora?</h2>
      <p className="max-h-28 overflow-auto font-bold">{descripcion}</p>
      <p id="efecto-fin">Solo se podrán registrar aplicaciones realizadas durante su vigencia. No podrás publicar más recetas y se descartará cualquier borrador sin publicar.</p>
      <Aviso resultado={error} />
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={secundario} disabled={pendiente} onClick={() => dialogo.current?.close()}>{error ? 'Cerrar y actualizar' : 'Cancelar'}</button>
        {!error && <button type="button" className={primario} disabled={pendiente} onClick={confirmar}>{pendiente ? 'Finalizando…' : 'Confirmar finalización'}</button>}
      </div>
    </dialog>
  </div>;
}

export default function Edicion({ tratamiento }: { tratamiento: TratamientoV2 }) {
  const { id, descripcion, estado, receta } = tratamiento;
  const [pendiente, setPendiente] = useState(false);
  const [aviso, setAviso] = useState<ResultadoFormulario | null>(null);

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendiente || aviso?.incierto) return;
    setPendiente(true);
    const datos = new FormData(event.currentTarget);
    const r = await editarDescripcionV2(id, datos).catch(() => incierto);
    setAviso(r.ok ? { ok: true, mensaje: 'Descripción guardada.' } : r);
    setPendiente(false);
  }

  return <section className={panel} aria-labelledby="edicion">
    <h2 id="edicion" className="visual-heading flex items-center gap-2 border-b border-outline-soft pb-3">
      <FilePenLine size={18} aria-hidden className="text-brand-900" />Edición del tratamiento
    </h2>
    <form className="space-y-3" onSubmit={guardar}>
      <label className={etiqueta}>Nombre o descripción
        <textarea key={descripcion} className={campo + ' sm:min-h-20'} name="descripcion" required defaultValue={descripcion}
          disabled={pendiente || aviso?.incierto} aria-invalid={!!aviso?.errores?.descripcion} onChange={() => setAviso(null)} />
      </label>
      <Aviso resultado={aviso} />
      <button className={primario} disabled={pendiente || aviso?.incierto}><Save size={16} aria-hidden />{pendiente ? 'Guardando…' : 'Guardar descripción'}</button>
    </form>
    {estado === 1 && <>
      <details className="group rounded-xl border border-outline-soft bg-canvas">
        <summary className="visual-focus flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold">
          <CirclePlus aria-hidden size={18} className="shrink-0 text-brand-900" />Preparar nueva receta
          <ChevronDown aria-hidden size={18} className="ml-auto shrink-0 group-open:rotate-180" />
        </summary>
        <div className="border-t border-outline-soft p-3 sm:p-5"><RecetaFormV2 tratamiento={id} receta={receta} /></div>
      </details>
      <Finalizar id={id} descripcion={descripcion} />
    </>}
  </section>;
}
