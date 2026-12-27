import type { PropsWithChildren } from 'react';
import { MantineProvider } from '@mantine/core';
import { Toaster } from 'react-hot-toast';
import { auth } from '@/auth';
import { contarAvisos } from '../lib/inventario/administracion';
import DashboardShell from '../components/DashboardShell';

export default async function DashboardLayout({ children }: PropsWithChildren) {
  const session = await auth();
  const avisos = session?.user.role === 'admin' ? await contarAvisos() : null;

  return <DashboardShell user={session?.user ?? { name: 'Invitado' }} avisos={avisos}>
    <MantineProvider defaultColorScheme="light">
      {children}
      <Toaster position="top-right" />
    </MantineProvider>
  </DashboardShell>;
}
