import Link from 'next/link';
import { enlaceConsulta, panelConsulta } from '@/app/components/inventario/ConsultasV2';
import RegistroV2 from '@/app/components/aplicaciones/RegistroV2';
import { fechaMadrid } from '@/app/lib/aplicaciones/v2-esquemas';
import type { TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

export default async function NuevaAplicacion() {
  await usuarioInventario();
  const tratamientos = await leerInventario<Pagina<TratamientoV2>>('/api/v2/tratamientos');
  return <main className={panelConsulta}>
    <Link href="/dashboard/aplicaciones" className={enlaceConsulta}>Volver a aplicaciones</Link>
    <h1 className="text-2xl font-bold">Registrar aplicación</h1>
    <RegistroV2 hoy={fechaMadrid()} tratamientos={tratamientos} />
  </main>;
}
