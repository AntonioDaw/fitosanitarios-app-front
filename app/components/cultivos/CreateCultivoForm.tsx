'use client';

import { useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

export type TipoCultivoField = { id: number; nombre: string; icono_url?: string };
export type CreateFormState = {
  errors: { nombre?: string[]; tipo?: string[] };
  message: string | null;
  values?: { nombre: string; tipo_id: string };
};

type Props = {
  tipos: TipoCultivoField[];
  action: (formData: FormData) => void;
  state: CreateFormState;
  initialValues?: { nombre: string; tipo_id: number | string };
  edit: boolean;
};

const fieldClass = 'visual-focus min-h-11 w-full rounded-lg border border-outline-soft bg-white px-3 py-2 text-ink aria-invalid:border-danger-700';

function Submit({ edit }: { edit: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="visual-focus min-h-11 w-full rounded-lg bg-brand-900 px-5 font-bold text-white hover:bg-brand-700 disabled:opacity-60 sm:w-auto">
    {pending ? 'Guardando…' : edit ? 'Actualizar Cultivo' : 'Crear Cultivo'}
  </button>;
}

export default function CreateCultivoForm({ tipos, state, action, initialValues, edit }: Props) {
  const tipo = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (state.errors.tipo && !state.errors.nombre) tipo.current?.focus();
  }, [state]);

  return <form action={action} className="space-y-5">
    <div className="grid gap-2">
      <label htmlFor="nombre" className="text-sm font-bold">Nombre del cultivo</label>
      <input id="nombre" name="nombre" type="text" required defaultValue={initialValues?.nombre ?? ''} placeholder="Variedad"
        aria-invalid={Boolean(state.errors.nombre)} aria-describedby={state.errors.nombre ? 'cultivo-nombre-error' : undefined} className={fieldClass} />
      {state.errors.nombre && <p id="cultivo-nombre-error" className="text-sm text-danger-700">{state.errors.nombre.join(', ')}</p>}
    </div>
    <div className="grid gap-2">
      <label htmlFor="tipo" className="text-sm font-bold">Tipo de cultivo</label>
      <select ref={tipo} id="tipo" name="tipo" required defaultValue={initialValues?.tipo_id?.toString() ?? ''}
        aria-invalid={Boolean(state.errors.tipo)} aria-describedby={state.errors.tipo ? 'cultivo-tipo-error' : undefined} className={fieldClass}>
        <option value="">Seleccione un tipo</option>
        {tipos.map((tipo) => <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
      </select>
      {state.errors.tipo && <p id="cultivo-tipo-error" className="text-sm text-danger-700">{state.errors.tipo.join(', ')}</p>}
    </div>
    {state.message && <p role="alert" className="rounded-lg border border-danger-100 bg-danger-100 p-3 text-sm text-danger-700">{state.message}</p>}
    <div className="border-t border-outline-soft pt-5"><Submit edit={edit} /></div>
  </form>;
}
