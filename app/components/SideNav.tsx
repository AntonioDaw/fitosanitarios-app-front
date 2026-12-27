import type { Ref } from 'react';
import { X } from 'lucide-react';
import NavLinks from './NavLinks';
import LogoutButton from './logoutButton';
import UserIdentity, { type DashboardUser } from './UserIdentity';

export default function SideNav({ user, mobile = false, onClose, onNavigate, closeButtonRef }: {
  user: DashboardUser;
  mobile?: boolean;
  onClose?: () => void;
  onNavigate?: (href: string) => void;
  closeButtonRef?: Ref<HTMLButtonElement>;
}) {
  return <div className="visual-system flex h-full min-h-0 flex-col overflow-hidden bg-brand-900 px-4 py-4 text-white">
    <div className="relative pt-1">
      <div className={mobile ? 'pr-8' : ''}><UserIdentity user={user} /></div>
      {mobile && <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Cerrar menú"
        className="visual-focus-dark absolute right-0 top-1 flex size-9 items-center justify-center rounded-lg text-brand-100 hover:bg-white/10 hover:text-white">
        <X size={20} aria-hidden="true" />
      </button>}
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-5">
      <NavLinks role={user.role} onNavigate={onNavigate} />
    </div>
    <div className="border-t border-white/15 pt-4"><LogoutButton userName={user.name} /></div>
  </div>;
}
