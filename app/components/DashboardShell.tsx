'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import SideNav from './SideNav';
import UserIdentity, { type DashboardUser } from './UserIdentity';
import { activeNavigationItem } from './NavLinks';
import { CampanaAvisos } from './inventario/Notificaciones';
import { visualBody, visualHeading } from '../ui/fonts';

function pageTitle(pathname: string) {
  if (pathname === '/dashboard/inventario/notificaciones') return 'Notificaciones';
  if (pathname.startsWith('/dashboard/inventario/incidencias')) return 'Incidencias';
  return activeNavigationItem(pathname).name;
}

export default function DashboardShell({ user, avisos, children }: {
  user: DashboardUser;
  avisos: number | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previousPath = useRef(pathname);
  const focusAfterNavigation = useRef(false);

  const closeMenu = useCallback((focus: 'trigger' | 'title' = 'trigger') => {
    setMenuOpen(false);
    window.requestAnimationFrame(() => {
      (focus === 'title' ? titleRef : menuButtonRef).current?.focus();
    });
  }, []);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (focusAfterNavigation.current) {
      focusAfterNavigation.current = false;
      window.requestAnimationFrame(() => titleRef.current?.focus());
    } else if (menuOpen) {
      window.requestAnimationFrame(() => closeMenu());
    }
  }, [pathname, menuOpen, closeMenu]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = [...drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !drawerRef.current.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawerRef.current.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }

    const desktop = window.matchMedia('(min-width: 1024px)');
    const onResize = () => { if (desktop.matches) closeMenu('title'); };
    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onResize);
    };
  }, [menuOpen, closeMenu]);

  function navigateFromMenu(href: string) {
    focusAfterNavigation.current = href !== pathname;
    closeMenu();
  }

  return <div className={`${visualBody.variable} ${visualHeading.variable} min-h-dvh bg-canvas lg:grid lg:h-dvh lg:grid-cols-[16rem_minmax(0,1fr)] lg:overflow-hidden`}>
    <aside className="hidden h-dvh min-h-0 lg:block" aria-label="Menú lateral">
      <SideNav user={user} />
    </aside>
    <div className="min-w-0 lg:h-dvh lg:overflow-y-auto">
      <header inert={menuOpen} className="visual-system sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto_auto] bg-brand-900 text-white lg:static lg:flex lg:min-h-[88px] lg:flex-wrap lg:items-center lg:justify-between lg:py-2 lg:border-b lg:border-outline-soft lg:bg-canvas lg:text-ink">
        <div className="col-start-1 row-start-1 flex h-16 min-w-0 items-center px-4 lg:hidden">
          <UserIdentity user={user} compact />
        </div>
        <h2 ref={titleRef} tabIndex={-1} className="visual-heading visual-focus col-span-3 row-start-2 flex min-h-14 items-center border-b border-outline-soft bg-canvas px-4 text-2xl text-ink lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:border-0 lg:bg-transparent lg:px-8">
          <span className="mr-3 hidden h-7 w-1.5 rounded-full bg-brand-900 lg:block" aria-hidden="true" />{pageTitle(pathname)}
        </h2>
        {user.role === 'admin' && <div className="col-start-2 row-start-1 flex items-center pr-2 lg:ml-auto lg:pr-8"><CampanaAvisos inicial={avisos} /></div>}
        <button ref={menuButtonRef} type="button" aria-label="Abrir menú" aria-expanded={menuOpen} aria-controls="dashboard-mobile-menu"
          onClick={() => setMenuOpen(true)} className="visual-focus-dark col-start-3 row-start-1 mr-4 flex size-10 self-center items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20 lg:hidden">
          <Menu size={23} aria-hidden="true" />
        </button>
      </header>
      <div inert={menuOpen} className="min-w-0 overflow-x-auto px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        {children}
      </div>
    </div>
    {menuOpen && <>
      <button type="button" aria-label="Cerrar menú" tabIndex={-1} onClick={() => closeMenu()}
        className="fixed inset-0 z-40 cursor-default bg-black/50 lg:hidden" />
      <aside ref={drawerRef} id="dashboard-mobile-menu" role="dialog" aria-modal="true" aria-label="Menú principal"
        className="fixed inset-y-0 left-0 z-50 h-dvh w-72 max-w-[calc(100vw-3rem)] shadow-xl lg:hidden">
        <SideNav user={user} mobile onClose={() => closeMenu()} onNavigate={navigateFromMenu} closeButtonRef={closeButtonRef} />
      </aside>
    </>}
  </div>;
}
