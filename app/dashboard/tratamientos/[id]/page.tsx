import Link from 'next/link';
import { enlaceConsulta, idDeRuta, panelConsulta, PaginacionConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { FormularioV2 } from '@/app/components/inventario/FormularioV2';
import RecetaFormV2 from '@/app/components/tratamientos/RecetaFormV2';
import { editarDescripcionV2, finalizarTratamientoV2 } from '@/app/lib/aplicaciones/v2-acciones';
import type { Receta, TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';
import { leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import type { Pagina } from '@/app/lib/inventario/v2-types';

function fecha(instante: string) {
  return new Date(instante).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
}
function RecetaMostrada({ receta }: { receta: Receta }) {
  return <div className="space-y-2">
    <p>Desde {fecha(receta.vigente_desde)} · publicada {fecha(receta.creada_en)} · responsable #{receta.actor_id}</p>
    {receta.motivo && <p>Motivo: {receta.motivo}</p>}
    <ul className="list-disc pl-6">{receta.productos.map((item) => <li key={item.producto_id}>{item.nombre} · {item.dosis_por_litro} {item.unidad_dosis}</li>)}</ul>
  </div>;
}

export default async function DetalleTratamiento({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<Consulta> }) {
  const admin = (await usuarioInventario()).role === 'admin';
  const id = idDeRuta((await params).id);
  const query = parametrosConsulta(await searchParams, []);
  const [tratamiento, historial] = await Promise.all([
    leerInventario<{data: TratamientoV2}>(`/api/v2/tratamientos/${id}`).then((r) => r.data),
    leerInventario<Pagina<Receta>>(`/api/v2/tratamientos/${id}/versiones`, query),
  ]);
  return <main className={panelConsulta}>
    <Link href="/dashboard/tratamientos" className={enlaceConsulta}>Volver a tratamientos</Link>
    <h1 className="text-2xl font-bold">{tratamiento.descripcion}</h1>
    <p>{tratamiento.estado === 2 ? 'Finalizado' : 'Activo'}{tratamiento.finalizado_en && ` · fin de vigencia ${fecha(tratamiento.finalizado_en)}`}</p>
    <p>Cultivos compatibles: {tratamiento.cultivos.map(({nombre}) => nombre).join(', ')}</p>
    <section className="border rounded p-4 space-y-2">
      <h2 className="font-semibold">{tratamiento.estado === 2 ? 'Última receta publicada' : 'Receta vigente'} · versión {tratamiento.receta.numero}</h2>
      <RecetaMostrada receta={tratamiento.receta} />
    </section>
    {admin && <section className="border rounded p-4 space-y-4">
      <h2 className="font-semibold">Edición del tratamiento</h2>
      <FormularioV2 action={editarDescripcionV2.bind(null,id)} texto="Guardar descripción"
        campos={[{ nombre: 'descripcion', titulo: 'Nombre o descripción', tipo: 'textarea', requerido: true, max: 4000, valor: tratamiento.descripcion }]} />
      {tratamiento.estado === 1 && <>
        <details className="border rounded p-3"><summary className="cursor-pointer">Preparar nueva receta</summary>
          <RecetaFormV2 tratamiento={id} receta={tratamiento.receta} />
        </details>
        <FormularioV2 action={finalizarTratamientoV2.bind(null,id)} texto="Finalizar tratamiento"
          confirmacion="¿Finalizar el tratamiento ahora? Solo se podrán registrar aplicaciones realizadas durante su vigencia." campos={[]} />
      </>}
    </section>}
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Historial de recetas</h2>
      {historial.data.map((receta) => <details key={receta.id} className="border rounded p-3">
        <summary>Versión {receta.numero} · {receta.id === tratamiento.receta.id ? tratamiento.estado === 2 ? 'Última' : 'Vigente' : 'Histórica'} · {fecha(receta.vigente_desde)}</summary>
        <RecetaMostrada receta={receta} />
      </details>)}
      <PaginacionConsulta params={query} pagination={historial.pagination} />
    </section>
  </main>;
}
