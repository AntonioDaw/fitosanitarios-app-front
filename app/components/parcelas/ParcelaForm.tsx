'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import type { CreateParcelaResponse, ParcelaFormValues } from '@/app/lib/parcelas/crearParcela';

const initialState: CreateParcelaResponse = { success: false, message: '', errors: {}, values: {} };
const inputClass = 'visual-focus min-h-11 w-full rounded-lg border border-outline-soft bg-white px-3 py-2 text-ink aria-invalid:border-danger-700';

function Guardar() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="visual-focus min-h-11 w-full rounded-lg bg-brand-900 px-5 py-2 font-bold text-white hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60 sm:w-auto">
    {pending ? 'Guardando…' : 'Guardar Parcela'}
  </button>;
}

export default function ParcelaForm({ action, initialData = {} }: {
  action: (formData: FormData) => Promise<CreateParcelaResponse>;
  initialData?: ParcelaFormValues;
}) {
  const [state, formAction] = useActionState(async (_state: CreateParcelaResponse, formData: FormData) => action(formData), {
    ...initialState, values: initialData,
  });
  const values = state.values ?? initialData;
  const nuevo = Object.keys(initialData).length === 0;

  return <form action={formAction} className="space-y-5" noValidate={false}>
    {!state.success && state.message && <p role="alert" className="rounded-lg border border-danger-100 bg-danger-100 p-3 text-sm text-danger-700">{state.message}</p>}

    <div className="grid gap-2">
      <label htmlFor="parcela-nombre" className="text-sm font-bold">Nombre</label>
      <input id="parcela-nombre" name="nombre" type="text" maxLength={255} required defaultValue={values.nombre ?? ''}
        aria-invalid={Boolean(state.errors?.nombre)} aria-describedby={state.errors?.nombre ? 'parcela-nombre-error' : undefined} className={inputClass} />
      {state.errors?.nombre && <p id="parcela-nombre-error" className="text-sm text-danger-700">{state.errors.nombre[0]}</p>}
    </div>

    <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
      <div className="grid gap-2">
        <label htmlFor="parcela-numero" className="text-sm font-bold">Número de parcela</label>
        <input id="parcela-numero" name="numero_parcela" type="text" inputMode="numeric" maxLength={3} required defaultValue={values.numero_parcela ?? ''}
          aria-invalid={Boolean(state.errors?.numero_parcela)} aria-describedby={state.errors?.numero_parcela ? 'parcela-numero-error' : undefined} className={inputClass} />
        {state.errors?.numero_parcela && <p id="parcela-numero-error" className="text-sm text-danger-700">{state.errors.numero_parcela[0]}</p>}
      </div>
      <div className="grid gap-2">
        <label htmlFor="parcela-area" className="text-sm font-bold">Superficie</label>
        <input id="parcela-area" name="area" type="text" inputMode="decimal" required defaultValue={values.area ?? ''}
          aria-invalid={Boolean(state.errors?.area)} aria-describedby={state.errors?.area ? 'parcela-area-error' : undefined} className={inputClass} />
        {state.errors?.area && <p id="parcela-area-error" className="text-sm text-danger-700">{state.errors.area[0]}</p>}
      </div>
    </div>

    {nuevo && <div className="grid gap-2">
      <label htmlFor="parcela-sectores" className="text-sm font-bold">Número de sectores</label>
      <input id="parcela-sectores" name="n_sectores" type="number" min="0" max="5" step="1" required defaultValue={values.n_sectores ?? ''}
        aria-invalid={Boolean(state.errors?.n_sectores)} aria-describedby={state.errors?.n_sectores ? 'parcela-sectores-error' : 'parcela-sectores-help'} className={inputClass} />
      <p id="parcela-sectores-help" className="text-sm text-ink-muted">Entre 0 y 5 sectores al crear la parcela.</p>
      {state.errors?.n_sectores && <p id="parcela-sectores-error" className="text-sm text-danger-700">{state.errors.n_sectores[0]}</p>}
    </div>}

    <div className="border-t border-outline-soft pt-5"><Guardar /></div>
  </form>;
}
