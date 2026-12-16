import React, { FC, PropsWithChildren } from 'react';
import SideNav from '../components/SideNav';
import { MantineProvider } from '@mantine/core';
import { Toaster } from 'react-hot-toast';
import { auth } from '@/auth';
import { contarAvisos } from '../lib/inventario/administracion';
import { CampanaAvisos } from '../components/inventario/Notificaciones';





const DashboardLayout: FC<PropsWithChildren> = async ({ children }) => {
    const admin = (await auth())?.user.role === 'admin';
    const avisos = admin ? await contarAvisos() : null;
    return (
        <div className='flex h-screen flex-col md:flex-row md:overflow-hidden'>
            <aside className='w-full flex-none md:w-64 bg-slate-700'>
                <SideNav />
            </aside>
            <div className='flex-grow p-6 md:overflow-y-auto md:p-12'>
                <MantineProvider defaultColorScheme="light">
                    {admin && <header className="flex justify-end pb-3"><CampanaAvisos inicial={avisos} /></header>}
                    {children}
                    <Toaster position="top-right" />
                </MantineProvider>
            </div>
        </div>
    )

}

export default DashboardLayout
