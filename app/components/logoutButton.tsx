'use client';

import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';

export default function LogoutButton({ userName }: { userName?: string | null }) {
  return <button type="button" onClick={() => signOut({ redirectTo: '/login' })}
    className="visual-focus-dark flex min-h-11 w-full items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-left text-sm font-bold text-white transition-colors hover:bg-white/20">
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-900" aria-hidden="true">
      {userName?.trim().charAt(0).toUpperCase() || 'U'}
    </span>
    <span className="min-w-0 flex-1">Cerrar sesión</span>
    <LogOut size={18} aria-hidden="true" className="shrink-0 text-brand-100" />
  </button>;
}
