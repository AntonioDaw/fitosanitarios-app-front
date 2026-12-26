import Link from 'next/link';
import { enlaceConsulta, idDeRuta, panelConsulta } from '@/app/components/inventario/ConsultasV2';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import ResumenV2 from '@/app/components/aplicaciones/ResumenV2';
import ResolucionAplicacion from '@/app/components/aplicaciones/ResolucionAplicacion';
import HistorialAprobacion from '@/app/components/aplicaciones/HistorialAprobacion';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import { requestLaravelWithAuth } from '@/app/lib/laravel-auth';
import { rechazarAplicacionV2 } from '@/app/lib/aplicaciones/v2-acciones';
import { estadosAplicacion, type AplicacionV2, type TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';
import { aplicacionCriticaV2 } from '@/app/lib/v2-response-contracts';
import { z } from 'zod';

function fechaMadrid(fecha: string) {
  return new Date(fecha).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
}

export default async function DetalleAplicacion({ params }: { params: Promise<{id:string}> }) {
  const usuario = await usuarioInventario();
  const id = idDeRuta((await params).id);
  const { data: a } = await leerInventario<{data: AplicacionV2}>(`/api/v2/aplicaciones/${id}`, undefined,
    z.object({ data: aplicacionCriticaV2 }) as unknown as z.ZodType<{data: AplicacionV2}>);
  const { data: tratamiento } = await leerInventario<{data: TratamientoV2}>(`/api/v2/tratamientos/${a.tratamiento_id}`);
  const admin = usuario.role === 'admin';
  const responsables = new Map<number, string>();
  const actores = new Set([a.autor_id, a.aprobada_por, a.anulada_por, a.rechazada_por]);
  if (admin) {
    await Promise.all([...actores].map(async (actor) => {
      if (!actor || String(actor) === usuario.id) return;
      try {
        const respuesta = await requestLaravelWithAuth(`/api/usuarios/${actor}`);
        if (respuesta.ok) {
          const datos: { data?: { name?: string } } = await respuesta.json();
          if (datos.data?.name) responsables.set(actor, datos.data.name);
        }
      } catch {
        // El identificador histórico sigue siendo válido si el catálogo no responde.
      }
    }));
  }
  const responsable = (actor: number | null) => actor && String(actor) === usuario.id
    ? usuario.name : actor ? responsables.get(actor) ?? `Usuario #${actor}` : 'Sin identificar';
  return <main className={panelConsulta}>
    <Link href="/dashboard/aplicaciones" className={enlaceConsulta}>Volver a aplicaciones</Link>
    <h1 className="text-2xl font-bold">Aplicación #{a.id} · {estadosAplicacion[a.estado]}</h1>
    <p>Tratamiento <Link className={enlaceConsulta} href={`/dashboard/tratamientos/${a.tratamiento_id}`}>{tratamiento.descripcion}</Link> · Receta {a.version_id === tratamiento.receta.id ? `v${tratamiento.receta.numero}` : `histórica #${a.version_id}`}</p>
    <p>Registrada el {fechaMadrid(a.registrada_en)} · Responsable {responsable(a.autor_id)}</p>
    {a.realizada_en && <p>Hora de realización {new Date(a.realizada_en).toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid' })}</p>}
    <ResumenV2 datos={a} />
    {a.observaciones && <p>Observaciones: {a.observaciones}</p>}
    {a.aprobada_en && <p>Aprobada el {fechaMadrid(a.aprobada_en)} por {responsable(a.aprobada_por)}</p>}
    {a.anulada_en && <p>Anulada el {fechaMadrid(a.anulada_en)} por {responsable(a.anulada_por)} · {a.modalidad_anulacion === 'con_reintegro' ? 'Con reintegro' : 'Sin reintegro'}{a.motivo_anulacion && ` · ${a.motivo_anulacion}`}</p>}
    {a.rechazada_en && <p>Rechazada el {fechaMadrid(a.rechazada_en)} por {responsable(a.rechazada_por)}{a.motivo_rechazo && ` · ${a.motivo_rechazo}`}</p>}
    {admin && <>
      <HistorialAprobacion aplicacion={a} />
      {a.estado !== 'rechazada' && <ResolucionAplicacion aplicacion={a} />}
    </>}
    {admin && a.estado === 'pendiente' && <section className="border rounded p-4">
      <FormularioV2 action={rechazarAplicacionV2.bind(null,id)} texto="Rechazar aplicación"
        confirmacion="¿Rechazar la aplicación pendiente? La operación quedará en el historial."
        campos={[{ nombre: 'motivo', titulo: 'Motivo del rechazo (opcional)', tipo: 'textarea', max: 4000 }]} />
    </section>}
  </main>;
}
