'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';

export const incierto = { ok: false, incierto: true, mensaje: 'No se recibió confirmación.' };

export default function Aviso({ resultado, alta = false }: { resultado: ResultadoFormulario | null; alta?: boolean }) {
  const aviso = useRef<HTMLDivElement>(null);
  useEffect(() => { if (resultado) aviso.current?.focus(); }, [resultado]);
  if (!resultado) return null;
  return <div ref={aviso} tabIndex={-1} role={resultado.ok ? 'status' : 'alert'}
    className={'visual-focus rounded-lg p-3 text-sm ' + (resultado.ok ? 'bg-brand-100 text-brand-900' : 'bg-danger-100 text-danger-700')}>
    <p className="font-bold">{resultado.mensaje}</p>
    {Object.entries(resultado.errores ?? {}).map(([clave, errores]) => {
      const linea = /^productos\.(\d+)\./.exec(clave);
      return <p key={clave}>{linea && `Producto ${Number(linea[1]) + 1} · `}{errores?.join(' ')}</p>;
    })}
    {resultado.estado === 401 && <a className="visual-focus underline" href="/login">Iniciar sesión</a>}
    {resultado.incierto && <p>Envío bloqueado. {alta
      ? <Link className="visual-focus underline" href="/dashboard/tratamientos">Comprueba el listado de tratamientos</Link>
      : <button type="button" className="visual-focus underline" onClick={() => window.location.reload()}>Recargar el detalle para comprobar el resultado</button>}</p>}
  </div>;
}
