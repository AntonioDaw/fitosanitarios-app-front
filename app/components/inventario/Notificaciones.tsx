'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { contarAvisos, marcarAviso } from '@/app/lib/inventario/administracion';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';
import { botonFormulario, MensajeFormulario } from './FormularioV2';

export function CampanaAvisos({ inicial }: { inicial: number | null }) {
  const ruta = usePathname();
  const [conteo, setConteo] = useState({ inicial, numero: inicial });
  const numero = conteo.inicial === inicial ? conteo.numero : inicial;
  useEffect(() => {
    let vigente = true;
    async function consultar() {
      if (document.visibilityState !== 'visible') return;
      const actual = await contarAvisos().catch(() => null);
      if (vigente) setConteo({ inicial, numero: actual });
    }
    const timer = window.setInterval(consultar, 60_000);
    window.addEventListener('focus', consultar);
    return () => { vigente = false; window.clearInterval(timer); window.removeEventListener('focus', consultar); };
  }, [ruta, inicial]);

  return <Link href="/dashboard/inventario/notificaciones" className="inline-flex items-center gap-2 rounded border py-2 px-3"
    aria-label={numero === null ? 'Notificaciones de inventario' : `Notificaciones de inventario, ${numero} sin leer`}>
    <Bell size={20} aria-hidden /> <span>Notificaciones</span>{numero !== null && <span className="rounded bg-blue-100 px-2">{numero}</span>}
  </Link>;
}

export function MarcarAviso({ id, todos = false }: { id: string | null; todos?: boolean }) {
  const router = useRouter();
  const lock = useRef(false);
  const [pendiente, actuar] = useTransition();
  const [resultado, setResultado] = useState<ResultadoFormulario | null>(null);
  return <div className="space-y-2">
    <button className={botonFormulario} disabled={pendiente} onClick={() => {
      if (lock.current) return;
      lock.current = true;
      actuar(async () => {
        try {
          const r = await marcarAviso(id);
          setResultado(r);
          if (r.ok) router.refresh();
        } catch { setResultado({ ok:false, mensaje:'No se pudo confirmar la lectura. Vuelve a consultar el buzón.' }); }
        finally { lock.current = false; }
      });
    }}>{pendiente ? 'Actualizando…' : todos ? 'Marcar todas como leídas' : 'Marcar como leída'}</button>
    {resultado && !resultado.ok && <MensajeFormulario resultado={resultado} />}
  </div>;
}
