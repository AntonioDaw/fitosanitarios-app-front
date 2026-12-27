'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Archive, Droplet, FlaskConical, Grid2X2, House, LandPlot,
  Leaf, ShieldCheck, Sprout, UsersRound,
} from 'lucide-react';

export const navigationItems = [
  { name: 'Inicio', href: '/dashboard', icon: House, adminOnly: true },
  { name: 'Parcelas', href: '/dashboard/parcelas', icon: LandPlot, adminOnly: true },
  { name: 'Sectores', href: '/dashboard/sectores', icon: Grid2X2, adminOnly: true },
  { name: 'Cultivos', href: '/dashboard/cultivos', icon: Leaf, adminOnly: true },
  { name: 'Plantar', href: '/dashboard/cultivos/plantar', icon: Sprout, adminOnly: true },
  { name: 'Productos', href: '/dashboard/productos', icon: FlaskConical, adminOnly: false },
  { name: 'Tratamientos', href: '/dashboard/tratamientos', icon: ShieldCheck, adminOnly: false },
  { name: 'Inventario', href: '/dashboard/inventario', icon: Archive, adminOnly: false },
  { name: 'Usuarios', href: '/dashboard/usuarios', icon: UsersRound, adminOnly: true },
  { name: 'Aplicaciones', href: '/dashboard/aplicaciones', icon: Droplet, adminOnly: false },
] as const;

export function activeNavigationItem(pathname: string) {
  return navigationItems
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0] ?? navigationItems[0];
}

export default function NavLinks({ role, onNavigate }: {
  role?: string;
  onNavigate?: (href: string) => void;
}) {
  const pathname = usePathname();
  const active = activeNavigationItem(pathname);

  return <nav aria-label="Navegación principal" className="flex flex-col gap-1">
    {navigationItems.filter((item) => role === 'admin' || !item.adminOnly).map((item) => {
      const Icon = item.icon;
      const selected = active.href === item.href;
      return <Link key={item.href} href={item.href} aria-current={selected ? 'page' : undefined}
        onClick={() => onNavigate?.(item.href)}
        className={`visual-focus-dark flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${selected
          ? 'bg-white font-bold text-brand-900'
          : 'text-white/90 hover:bg-white/10 hover:text-white'}`}>
        <Icon size={20} strokeWidth={1.9} aria-hidden="true" className={selected ? 'text-brand-900' : 'text-brand-100'} />
        <span className="min-w-0 [overflow-wrap:anywhere]">{item.name}</span>
      </Link>;
    })}
  </nav>;
}
