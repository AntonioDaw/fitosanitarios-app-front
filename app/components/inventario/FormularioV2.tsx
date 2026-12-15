'use client';

import { useActionState, useState, type FormEvent } from 'react';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';

export type Campo = {
  nombre: string;
  titulo: string;
  valor?: string;
  tipo?: 'date' | 'textarea' | 'decimal';
  opciones?: [string, string][];
  requerido?: boolean;
  max?: number;
};

export const botonFormulario = 'rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50';
const control = 'w-full rounded border p-2';

export function CamposFormulario({ campos, valores, onChange, errores }: {
  campos: Campo[];
  valores: Record<string, string>;
  onChange: (nombre: string, valor: string) => void;
  errores?: ResultadoFormulario['errores'];
}) {
  return campos.map(({ nombre, titulo, tipo, opciones, requerido, max }) => {
    const props = {
      name: nombre, required: requerido, value: valores[nombre] ?? '',
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => onChange(nombre, event.target.value),
      className: control,
      'aria-invalid': Boolean(errores?.[nombre]?.length),
    };
    return <label key={nombre} className="grid gap-1">
      <span>{titulo}</span>
      {opciones ? <select {...props}><option value="">Selecciona / Sin asignar</option>
        {opciones.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        : tipo === 'textarea' ? <textarea {...props} maxLength={max} />
          : <input {...props} type={tipo === 'date' ? 'date' : 'text'} maxLength={max} inputMode={tipo === 'decimal' ? 'decimal' : undefined} />}
      {errores?.[nombre]?.map((error) => <span className="text-sm text-red-800" key={error}>{error}</span>)}
    </label>;
  });
}

export function MensajeFormulario({ resultado }: { resultado: ResultadoFormulario | null }) {
  if (!resultado) return null;
  return <div role={resultado.ok ? 'status' : 'alert'} className={resultado.ok ? 'text-green-800' : 'text-red-800'}>
    {resultado.mensaje}
    {resultado.estado === 401 && <> <a href="/login" className="underline">Iniciar sesión</a></>}
  </div>;
}

export function FormularioV2({ campos, action, texto, caducidad, confirmacion }: {
  campos: Campo[];
  action: (formulario: FormData) => Promise<ResultadoFormulario>;
  texto: string;
  caducidad?: { fecha: string | null; version: number };
  confirmacion?: string;
}) {
  const [valores, setValores] = useState(() => Object.fromEntries(campos.map((campo) => [campo.nombre, campo.valor ?? ''])));
  const [vigente, setVigente] = useState(caducidad);
  const [resultado, enviar, pendiente] = useActionState(async (_: ResultadoFormulario | null, form: FormData) => {
    const respuesta = await action(form);
    if (respuesta.caducidad) setVigente(respuesta.caducidad);
    if (vigente && respuesta.ok) {
      // La ruta se revalida y entrega la nueva revisión del lote.
      setValores({ caduca_el: String(form.get('caduca_el') ?? ''), motivo: '' });
    }
    return respuesta;
  }, null);
  const actual = vigente && caducidad && vigente.version > caducidad.version ? vigente : caducidad;
  function confirmar(event: FormEvent<HTMLFormElement>) {
    const pregunta = actual ? `¿Cambiar la caducidad de ${actual.fecha ?? 'sin fecha'} a ${valores.caduca_el || 'sin fecha'}?` : confirmacion;
    if (pregunta && !window.confirm(pregunta)) event.preventDefault();
  }
  return <form action={enviar} onSubmit={confirmar}>
    <fieldset disabled={pendiente} className="space-y-3">
      {actual && <>
        <p>Caducidad vigente: {actual.fecha ?? 'Sin fecha'}</p>
        <input type="hidden" name="caducidad_version" value={actual.version} />
      </>}
      <MensajeFormulario resultado={resultado} />
      <CamposFormulario campos={campos} valores={valores} onChange={(nombre, valor) => setValores((prev) => ({ ...prev, [nombre]: valor }))} errores={resultado?.errores} />
      <button className={botonFormulario}>{pendiente ? 'Guardando…' : texto}</button>
    </fieldset>
  </form>;
}
