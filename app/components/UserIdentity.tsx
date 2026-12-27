import { GiFarmTractor } from 'react-icons/gi';

export type DashboardUser = { name?: string | null; role?: string };

export default function UserIdentity({ user, compact = false }: { user: DashboardUser; compact?: boolean }) {
  return <div className={`flex min-w-0 items-center ${compact ? 'gap-3' : 'gap-3 border-b border-white/15 pb-4'}`}>
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-brand-100" aria-hidden="true">
      <GiFarmTractor size={22} />
    </span>
    <span className="min-w-0">
      <strong className="visual-heading block max-w-36 text-sm leading-4 text-white [overflow-wrap:anywhere]">{user.name || 'Invitado'}</strong>
      <span className="block text-[11px] font-bold uppercase tracking-wide text-brand-100">{user.role === 'admin' ? 'Admin' : 'Usuario'}</span>
    </span>
  </div>;
}
