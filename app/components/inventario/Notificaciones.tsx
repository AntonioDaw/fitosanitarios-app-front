'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { contarAvisos, marcarAviso } from '@/app/lib/inventario/administracion';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';
import { MensajeFormulario } from './FormularioV2';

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

  return <Link href="/dashboard/inventario/notificaciones" className="visual-bell relative inline-flex size-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 lg:w-auto lg:border-outline-soft lg:bg-white lg:px-4 lg:text-ink lg:hover:bg-surface-muted"
    aria-label={numero === null ? 'Notificaciones de inventario' : `Notificaciones de inventario, ${numero} sin leer`}>
    <Bell size={20} aria-hidden /> <span className="hidden text-sm font-bold lg:inline">Notificaciones</span>{numero !== null && <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-brand-100 px-1 text-[11px] font-bold leading-5 text-brand-900 lg:static lg:min-w-6 lg:bg-brand-900 lg:text-white">{numero}</span>}
  </Link>;
}

export function MarcarAviso({ id, todos = false }: { id: string | null; todos?: boolean }) {
  const router = useRouter();
  const lock = useRef(false);
  const [pendiente, actuar] = useTransition();
  const [resultado, setResultado] = useState<ResultadoFormulario | null>(null);
  return <div className="space-y-2">
    <button type="button" className={`visual-focus rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50 ${todos ? 'bg-brand-900 text-white hover:bg-brand-700' : 'border border-outline-soft bg-surface-muted text-brand-900 hover:bg-brand-100'}`} disabled={pendiente} onClick={() => {
      if (lock.current) return;
      lock.current = true;
      setResultado(null);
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
