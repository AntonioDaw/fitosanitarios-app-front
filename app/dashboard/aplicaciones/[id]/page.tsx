import Link from 'next/link';
import { enlaceConsulta, idDeRuta, panelConsulta } from '@/app/components/inventario/ConsultasV2';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import ResumenV2 from '@/app/components/aplicaciones/ResumenV2';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import { rechazarAplicacionV2 } from '@/app/lib/aplicaciones/v2-acciones';
import { estadosAplicacion, type AplicacionV2, type TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';

export default async function DetalleAplicacion({ params }: { params: Promise<{id:string}> }) {
  const usuario = await usuarioInventario();
  const id = idDeRuta((await params).id);
  const { data: a } = await leerInventario<{data: AplicacionV2}>(`/api/v2/aplicaciones/${id}`);
  const { data: tratamiento } = await leerInventario<{data: TratamientoV2}>(`/api/v2/tratamientos/${a.tratamiento_id}`);
  const responsable = String(a.autor_id) === usuario.id ? usuario.name : `Usuario #${a.autor_id}`;
  return <main className={panelConsulta}>
    <Link href="/dashboard/aplicaciones" className={enlaceConsulta}>Volver a aplicaciones</Link>
    <h1 className="text-2xl font-bold">Aplicación #{a.id} · {estadosAplicacion[a.estado]}</h1>
    <p>Tratamiento <Link className={enlaceConsulta} href={`/dashboard/tratamientos/${a.tratamiento_id}`}>{tratamiento.descripcion}</Link> · Receta {a.version_id === tratamiento.receta.id ? `v${tratamiento.receta.numero}` : `histórica #${a.version_id}`}</p>
    <p>Registrada el {new Date(a.registrada_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })} · Responsable {responsable}</p>
    {a.realizada_en && <p>Hora de realización {new Date(a.realizada_en).toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid' })}</p>}
    <ResumenV2 datos={a} />
    {a.observaciones && <p>Observaciones: {a.observaciones}</p>}
    {a.rechazada_en && <p>Rechazada el {new Date(a.rechazada_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })} por usuario #{a.rechazada_por}{a.motivo_rechazo && ` · ${a.motivo_rechazo}`}</p>}
    {usuario.role === 'admin' && a.estado === 'pendiente' && <section className="border rounded p-4">
      <FormularioV2 action={rechazarAplicacionV2.bind(null,id)} texto="Rechazar aplicación"
        confirmacion="¿Rechazar la aplicación pendiente? La operación quedará en el historial."
        campos={[{ nombre: 'motivo', titulo: 'Motivo del rechazo (opcional)', tipo: 'textarea', max: 4000 }]} />
    </section>}
  </main>;
}
