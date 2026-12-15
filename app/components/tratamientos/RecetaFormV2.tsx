'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { buscarCultivosReceta, buscarProductosReceta, crearTratamientoV2, leerTratamientoParaEditar, publicarRecetaV2 } from '@/app/lib/aplicaciones/v2-acciones';
import type { Receta, Respuesta } from '@/app/lib/aplicaciones/v2-tipos';
import type { UnidadBase } from '@/app/lib/inventario/v2-schemas';
import { botonFormulario, MensajeFormulario } from '../inventario/FormularioV2';

type Producto = { id: number; nombre: string; unidad_base: UnidadBase | null };
type Linea = Producto & { dosis: string };
type Opcion = { id: number; nombre: string };

export default function RecetaFormV2({ tipos, tratamiento, receta }: { tipos?: Opcion[]; tratamiento?: number; receta?: Receta }) {
  const router = useRouter();
  const ocupado = useRef(false);
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<Respuesta<unknown> | null>(null);
  const [tipo, setTipo] = useState(0);
  const [cultivos, setCultivos] = useState<Opcion[]>([]);
  const [elegidos, setElegidos] = useState<number[]>([]);
  const [descripcion, setDescripcion] = useState('');
  const [motivo, setMotivo] = useState('');
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState<{ actual: number; ultima: number; filas: Producto[] } | null>(null);
  const [lineas, setLineas] = useState<Linea[]>(() => receta?.productos.map((p) => ({
    id: p.producto_id, nombre: p.nombre, unidad_base: p.unidad_base, dosis: p.dosis_por_litro,
  })) ?? []);
  const [esperada, setEsperada] = useState(receta?.id);
  const [cambioFijado, setCambioFijado] = useState(false);
  const [recetaRemota, setRecetaRemota] = useState<Receta>();

  async function ejecutar(tarea: () => Promise<void>) {
    if (ocupado.current) return;
    ocupado.current = true;
    setProcesando(true);
    try { await tarea(); }
    catch { setResultado({ ok: false, mensaje: 'No se recibió confirmación. Consulta el estado antes de reintentar.' }); setCambioFijado(true); }
    finally { ocupado.current = false; setProcesando(false); }
  }

  function cambiarTipo(id: number) {
    void ejecutar(async () => {
      setTipo(id); setElegidos([]); setCultivos([]);
      if (!id) return;
      const r = await buscarCultivosReceta(id);
      if (r.datos) setCultivos(r.datos);
      else setResultado(r);
    });
  }

  function buscar(page: number) {
    void ejecutar(async () => {
      const r = await buscarProductosReceta(texto, page);
      if (r.datos) setPagina({ filas: r.datos.data, actual: r.datos.pagination.current_page, ultima: r.datos.pagination.last_page });
      else setResultado(r);
    });
  }

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void ejecutar(async () => {
      const productos = lineas.map(({ id, dosis }) => ({ producto_id: id, dosis_por_litro: dosis }));
      if (tratamiento) {
        const r = await publicarRecetaV2(tratamiento, { productos, motivo, version_esperada: esperada });
        setResultado(r);
        if (r.datos) { setEsperada(r.datos.id); setMotivo(''); router.refresh(); }
        if (r.estado === 409 || r.incierto) { setCambioFijado(true); setRecetaRemota(undefined); }
      } else {
        const r = await crearTratamientoV2({ tipo_id: tipo, descripcion, cultivos: elegidos, productos, motivo });
        setResultado(r);
        if (r.datos) router.push(`/dashboard/tratamientos/${r.datos.id}`);
        if (r.incierto) setCambioFijado(true);
      }
    });
  }
  return <form className="space-y-4" onSubmit={guardar}>
    <MensajeFormulario resultado={resultado} />
    {Object.values(resultado?.errores ?? {}).flat().map((error, i) => <p key={i} className="text-sm text-red-800">{error}</p>)}
    {cambioFijado && tratamiento && <section className="space-y-2 border rounded p-3">
      <button type="button" className={botonFormulario} disabled={procesando} onClick={() => void ejecutar(async () => {
        const r = await leerTratamientoParaEditar(tratamiento);
        if (r.datos?.estado === 1) setRecetaRemota(r.datos.receta);
        else setResultado(r.datos ? { ok: false, mensaje: 'El tratamiento está finalizado.' } : r);
      })}>Consultar receta vigente</button>
      {recetaRemota && <>
        <p>Versión vigente {recetaRemota.numero}. Compara sus dosis con las de tu borrador.</p>
        <ul className="list-disc pl-5">{recetaRemota.productos.map((item) => <li key={item.producto_id}>{item.nombre} · {item.dosis_por_litro} {item.unidad_dosis}</li>)}</ul>
        <button type="button" className="underline" onClick={() => {
          setEsperada(recetaRemota.id); setCambioFijado(false); setRecetaRemota(undefined); setResultado(null);
        }}>Usar esta versión como base y conservar mi borrador</button>
      </>}
    </section>}
    <fieldset disabled={procesando} className="space-y-4">
      {!tratamiento && <>
        <label className="grid gap-1">Nombre o descripción <textarea className="rounded border p-2" required maxLength={4000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} /></label>
        <label className="grid gap-1">Tipo de cultivo <select className="rounded border p-2" required value={tipo || ''} onChange={(e) => cambiarTipo(Number(e.target.value))}>
          <option value="">Selecciona un tipo</option>{tipos?.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
        </select></label>
        {tipo > 0 && <fieldset className="border rounded p-3"><legend>Cultivos compatibles</legend>
          {!cultivos.length && <p>Este tipo no tiene cultivos disponibles.</p>}
          {cultivos.map((cultivo) => <label key={cultivo.id} className="block">
            <input type="checkbox" checked={elegidos.includes(cultivo.id)} onChange={(e) => setElegidos(e.target.checked ? [...elegidos, cultivo.id] : elegidos.filter((id) => id !== cultivo.id))} /> {cultivo.nombre}
          </label>)}
        </fieldset>}
      </>}
      <fieldset className="border rounded p-3 space-y-3">
        <legend>Productos y dosis por litro</legend>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="grid gap-1">Buscar producto <input value={texto} onChange={(e) => setTexto(e.target.value)} className="rounded border p-2" /></label>
          <button type="button" className={botonFormulario} onClick={() => buscar(1)}>Buscar productos</button>
        </div>
        {pagina && <div className="space-y-2">
          {pagina.filas.length === 0 && <p>Esta página no contiene productos activos con unidad base.</p>}
          <ul>{pagina.filas.map((producto) => <li key={producto.id}>
            <button type="button" className="underline disabled:opacity-50" disabled={lineas.length >= 50 || lineas.some((p) => p.id === producto.id)}
              onClick={() => setLineas([...lineas, { ...producto, dosis: '' }])}>Añadir {producto.nombre}</button>
          </li>)}</ul>
          <nav className="flex gap-3 flex-wrap" aria-label="Páginas de productos">
            <button type="button" className="underline disabled:opacity-50" disabled={pagina.actual <= 1} onClick={() => buscar(pagina.actual - 1)}>Anterior</button>
            <span>Página {pagina.actual} de {pagina.ultima}</span>
            <button type="button" className="underline disabled:opacity-50" disabled={pagina.actual >= pagina.ultima} onClick={() => buscar(pagina.actual + 1)}>Siguiente</button>
          </nav>
        </div>}
        {lineas.map((linea) => <div key={linea.id} className="flex flex-wrap gap-3 items-end">
          <label className="grid gap-1">{linea.nombre} · dosis ({linea.unidad_base === 'l' ? 'ml/L' : 'g/L'})
            <input required inputMode="decimal" className="rounded border p-2" value={linea.dosis}
              onChange={(e) => setLineas(lineas.map((p) => p.id === linea.id ? { ...p, dosis: e.target.value } : p))} />
          </label>
          <button type="button" className="underline" onClick={() => setLineas(lineas.filter((p) => p.id !== linea.id))}>Quitar {linea.nombre}</button>
        </div>)}
      </fieldset>
      <label className="grid gap-1">Motivo (opcional) <textarea className="rounded border p-2" maxLength={4000} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
      <button className={botonFormulario} disabled={cambioFijado || lineas.length === 0}>{procesando ? 'Procesando…' : tratamiento ? 'Publicar receta' : 'Crear y activar tratamiento'}</button>
    </fieldset>
  </form>;
}
