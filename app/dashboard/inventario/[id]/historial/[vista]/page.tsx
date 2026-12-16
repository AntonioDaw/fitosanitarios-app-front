import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FiltrosConsulta, PaginacionConsulta, TablaConsulta, enlaceConsulta, idDeRuta, panelConsulta, parametrosConsulta, type Consulta } from '@/app/components/inventario/ConsultasV2';
import { inventarioApi, leerInventario, usuarioInventario } from '@/app/lib/inventario/v2-api';
import { etiquetaMovimiento, tiposMovimiento } from '@/app/lib/inventario/operaciones';
import { z } from 'zod';
import type { Adquisicion, Movimiento, Pagina, Partida, ProductoCatalogo, Rectificacion } from '@/app/lib/inventario/v2-types';

const vistas = {
  adquisiciones: { titulo: 'Adquisiciones', orden: [['fecha_adquisicion', 'Fecha'], ['cantidad', 'Cantidad'], ['precio_total', 'Precio total']] },
  movimientos: { titulo: 'Movimientos', orden: [['ocurrida_en', 'Fecha'], ['cantidad_delta', 'Cantidad'], ['valor_delta', 'Importe']] },
  partidas: { titulo: 'Partidas', orden: [['fecha_fifo', 'Fecha FIFO'], ['cantidad_disponible', 'Cantidad disponible']] },
  rectificaciones: { titulo: 'Rectificaciones de caducidad', orden: [] },
} satisfies Record<string, { titulo: string; orden: [string, string][] }>;

function fechaHora(fecha: string) {
  // Algunas lecturas devuelven un timestamp SQL en UTC y otras un ISO 8601.
  const valor = new Date(fecha.includes(' ') ? `${fecha.replace(' ', 'T')}Z` : fecha);
  return Number.isNaN(valor.getTime()) ? fecha :
    new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' }).format(valor);
}

export default async function HistorialInventario({ params, searchParams }: {
  params: Promise<{ id: string; vista: string }>; searchParams: Promise<Consulta>;
}) {
  await usuarioInventario(true);
  const ruta = await params;
  if (!Object.hasOwn(vistas, ruta.vista)) notFound();
  const vista = ruta.vista as keyof typeof vistas;
  const id = idDeRuta(ruta.id);
  const consulta = await searchParams;
  const lote = typeof consulta.lote_id === 'string' ? idDeRuta(consulta.lote_id) : null;
  if ((vista === 'partidas' || vista === 'rectificaciones') && lote === null) notFound();
  const { titulo, orden } = vistas[vista];
  const tipos = Object.entries(tiposMovimiento);
  const filtros = parametrosConsulta(vista === 'rectificaciones' ? { page: consulta.page } : consulta, orden, vista === 'movimientos' ? tipos : [], 'tipo');
  if (vista === 'movimientos') {
    for (const filtro of ['desde', 'hasta'] as const) {
      const valor = z.string().date().safeParse(consulta[filtro]);
      if (valor.success) filtros.set(filtro, valor.data);
    }
    if ((filtros.get('hasta') ?? '9999') < (filtros.get('desde') ?? '')) filtros.delete('hasta');
  }
  const urlApi = new URLSearchParams(filtros);
  if (vista === 'adquisiciones' || vista === 'movimientos') {
    urlApi.set('producto_id', String(id));
    if (lote !== null) urlApi.set('lote_id', String(lote));
  }
  if (lote !== null) filtros.set('lote_id', String(lote));

  const rutaApi = vista === 'partidas' ? `lotes/${lote}/partidas` :
    vista === 'rectificaciones' ? `lotes/${lote}/rectificaciones-caducidad` : vista;
  const [producto, resultado] = await Promise.all([
    leerInventario<ProductoCatalogo>(`/api/productos/${id}`),
    leerHistorial(vista, `${inventarioApi}/${rutaApi}`, urlApi, id),
  ]);
  return <main className={panelConsulta}>
    <Link href={`/dashboard/inventario/${id}`} className={enlaceConsulta}>Volver a lotes</Link>
    <h1 className="text-2xl font-bold">{titulo} de {producto.nombre}</h1>
    {lote !== null && <p>Lote #{lote}</p>}
    {vista !== 'rectificaciones' && <FiltrosConsulta params={filtros} orden={orden}
      filtros={vista === 'movimientos' ? tipos : undefined} filtro="tipo" etiqueta="Tipo de movimiento"
      fechas={vista === 'movimientos'} />}
    <TablaConsulta columnas={resultado.columnas} filas={resultado.filas} />
    <PaginacionConsulta params={filtros} pagination={resultado.pagination} />
  </main>;
}

async function leerHistorial(vista: keyof typeof vistas, ruta: string, params: URLSearchParams, producto: number) {
  switch (vista) {
    case 'adquisiciones': {
      const pagina = await leerInventario<Pagina<Adquisicion>>(ruta, params);
      return {
        columnas: ['Adquisición', 'Fecha', 'Lote', 'Proveedor', 'Cantidad', 'Precio total', 'Coste unitario', 'Observaciones'],
        filas: pagina.data.map((fila) => ({ id: fila.id, valores: [
          fila.id, fila.fecha_adquisicion, fila.numero_lote, fila.proveedor, `${fila.cantidad} ${fila.unidad_base}`,
          `${fila.precio_total} ${fila.moneda}`, `${fila.coste_unitario} ${fila.moneda}/${fila.unidad_base}`, fila.observaciones ?? '—',
        ] })), pagination: pagina.pagination,
      };
    }
    case 'movimientos': {
      const pagina = await leerInventario<Pagina<Movimiento>>(ruta, params);
      return {
        columnas: ['Movimiento', 'Fecha', 'Tipo', 'Operación', 'Responsable', 'Lote', 'Partida', 'Cantidad', 'Importe', 'Motivo'],
        filas: pagina.data.map((fila) => ({ id: fila.id, valores: [
          fila.id, fechaHora(fila.ocurrida_en), etiquetaMovimiento(fila.tipo, fila.cantidad_delta),
          fila.aplicacion_id
            ? <Link key="origen" className={enlaceConsulta} href={`/dashboard/aplicaciones/${fila.aplicacion_id}`}>#{fila.operacion_id} · Aplicación #{fila.aplicacion_id}</Link>
            : fila.adquisicion_id && fila.tipo === 'adquisicion'
              ? <Link key="origen" className={enlaceConsulta} href={`/dashboard/inventario/${producto}/historial/adquisiciones?lote_id=${fila.lote_id}`}>#{fila.operacion_id} · Adquisición #{fila.adquisicion_id}</Link>
              : `#${fila.operacion_id}`,
          `Usuario #${fila.actor_id}`, fila.numero_lote,
          <Link key="partida" className={enlaceConsulta} href={`/dashboard/inventario/${producto}/historial/partidas?lote_id=${fila.lote_id}`}>#{fila.partida_id}</Link>,
          `${fila.cantidad_delta} ${fila.unidad_base}`, `${fila.valor_delta} ${fila.moneda}`, fila.motivo ?? '—',
        ] })), pagination: pagina.pagination,
      };
    }
    case 'partidas': {
      const pagina = await leerInventario<Pagina<Partida>>(ruta, params);
      return {
        columnas: ['Partida', 'Fecha FIFO', 'Proveedor', 'Adquisición', 'Cantidad disponible', 'Valor disponible'],
        filas: pagina.data.map((fila) => ({ id: fila.id, valores: [
          fila.id, fechaHora(fila.fecha_fifo), fila.proveedor ?? '—', fila.adquisicion_id ?? '—', fila.cantidad_disponible, `${fila.valor_disponible} ${fila.moneda}`,
        ] })), pagination: pagina.pagination,
      };
    }
    case 'rectificaciones': {
      const pagina = await leerInventario<Pagina<Rectificacion>>(ruta, params);
      return {
        columnas: ['Fecha de rectificación', 'Responsable', 'Caducidad anterior', 'Caducidad nueva', 'Motivo'],
        filas: pagina.data.map((fila) => ({ id: fila.id, valores: [
          fechaHora(fila.ocurrida_en), fila.actor_id, fila.caducidad_anterior ?? 'Sin fecha', fila.caducidad_nueva ?? 'Sin fecha', fila.motivo,
        ] })), pagination: pagina.pagination,
      };
    }
  }
}
