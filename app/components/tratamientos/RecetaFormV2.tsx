'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { crearTratamientoV2, leerTratamientoParaEditar, publicarRecetaV2 } from '@/app/lib/aplicaciones/v2-acciones';
import type { Receta } from '@/app/lib/aplicaciones/v2-tipos';
import type { ResultadoFormulario } from '@/app/lib/inventario/v2-types';
import Aviso, { incierto } from './Aviso';
import CultivosAlta, { type Opcion } from './CultivosAlta';
import BuscarProductos, { type Producto, unidad } from './BuscarProductos';
import { campo, DatosReceta, etiqueta, primario, secundario } from './Presentacion';

type Linea = Producto & { dosis: string };
type Props = { tipos: Opcion[]; tratamiento?: never; receta?: never } | { tratamiento: number; receta: Receta; tipos?: never };

function lineasDe(receta?: Receta): Linea[] {
  return receta?.productos.map((p) => ({
    id: p.producto_id, nombre: p.nombre, unidad_base: p.unidad_base, dosis: p.dosis_por_litro,
  })) ?? [];
}

export default function RecetaFormV2({ tipos, tratamiento, receta }: Props) {
  const router = useRouter();
  const ocupado = useRef(false);
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoFormulario | null>(null);
  const [motivo, setMotivo] = useState('');
  const [lineas, setLineas] = useState(() => lineasDe(receta));
  const [base, setBase] = useState(receta);
  const [remota, setRemota] = useState<Receta>();
  const [consulta, setConsulta] = useState('');
  const bloqueado = !!(resultado?.incierto || resultado?.estado === 409 || (tipos && resultado?.ok));

  async function comparar() {
    if (!tratamiento || ocupado.current) return;
    ocupado.current = true;
    setProcesando(true);
    setRemota(undefined);
    try {
      const r = await leerTratamientoParaEditar(tratamiento);
      if (r.datos?.estado === 1) {
        setRemota(r.datos.receta);
        setConsulta('');
        router.refresh();
      } else setConsulta(r.datos ? 'El tratamiento ya no está activo. No se pueden publicar recetas.' : r.mensaje);
    } catch { setConsulta('No se pudo consultar la receta. Vuelve a intentarlo.'); }
    finally { ocupado.current = false; setProcesando(false); }
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado.current || bloqueado || !lineas.length) return;
    const datos = new FormData(e.currentTarget);
    ocupado.current = true;
    setProcesando(true);
    setConsulta('');
    setRemota(undefined);
    try {
      const productos = lineas.map((p) => ({ producto_id: p.id, dosis_por_litro: p.dosis, unidad_dosis: unidad(p) }));
      if (tratamiento && base) {
        const r = await publicarRecetaV2(tratamiento, { productos, motivo, version_esperada: base.id });
        if (!r.datos) { setResultado(r); return; }
        if (r.datos.id === base.id) {
          setResultado({ ok: true, mensaje: 'Productos y dosis sin cambios. No se creó una versión ni se guardó otro motivo.' });
          return;
        }
        setBase(r.datos);
        setLineas(lineasDe(r.datos));
        setMotivo('');
        setResultado({ ok: true, mensaje: `Receta publicada · versión ${r.datos.numero}.` });
      } else if (tipos) {
        const r = await crearTratamientoV2({
          tipo_id: Number(datos.get('tipo')), descripcion: datos.get('descripcion'),
          cultivos: datos.getAll('cultivos').map(Number), productos, motivo,
        });
        setResultado(r);
        if (r.datos) router.push(`/dashboard/tratamientos/${r.datos.id}`);
      }
    } catch { setResultado(incierto); }
    finally { ocupado.current = false; setProcesando(false); }
  }

  function cambiarLineas(nuevas: Linea[], foco?: number) {
    setLineas(nuevas);
    if (!bloqueado) setResultado(null);
    if (foco !== undefined) requestAnimationFrame(() => document.getElementById(`dosis-${foco}`)?.focus());
  }

  return <form className="@container min-w-0 space-y-4" onSubmit={guardar} aria-label={tratamiento ? 'Nueva receta' : 'Alta de tratamiento'}>
    <fieldset disabled={procesando || bloqueado} className="min-w-0 space-y-4">
      {tipos && <CultivosAlta tipos={tipos} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="visual-heading">Productos y dosis por litro</h3>
        <span className="visual-status" aria-live="polite">{lineas.length} de 50 productos</span>
      </div>
      {base && <p className="text-sm text-ink-muted">Borrador basado en la versión {base.numero}. Al publicar se sustituirá la receta completa.</p>}
      <BuscarProductos lineas={lineas} agregar={(p) => cambiarLineas([...lineas, { ...p, dosis: '' }], p.id)} />
      {!lineas.length ? <p role="status" className="text-sm text-ink-muted">Busca y añade al menos un producto activo con unidad base.</p> :
        <ol className="space-y-2">{lineas.map((linea, i) => <li key={linea.id}
          className="grid min-w-0 items-end gap-2 rounded-lg border border-outline-soft bg-white p-3 @lg:grid-cols-[minmax(0,1fr)_auto]">
          <label className={etiqueta + ' @lg:grid-cols-[minmax(0,1fr)_13rem] @lg:items-center'}>
            <span>{i + 1}. {linea.nombre} · dosis ({unidad(linea)})</span>
            <input id={`dosis-${linea.id}`} required inputMode="decimal" className={campo + ' font-mono'} value={linea.dosis}
              aria-invalid={!!resultado?.errores?.[`productos.${i}.dosis_por_litro`]}
              onChange={(e) => cambiarLineas(lineas.map((p) => p.id === linea.id ? { ...p, dosis: e.target.value } : p))} />
          </label>
          <button type="button" className={secundario + ' text-danger-700'} aria-label={`Quitar ${linea.nombre}`}
            onClick={(event) => {
              const resto = lineas.filter((p) => p.id !== linea.id);
              cambiarLineas(resto, (resto[i] ?? resto.at(-1))?.id);
              if (!resto.length) event.currentTarget.form?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
            }}><Trash2 size={16} aria-hidden />Quitar</button>
        </li>)}</ol>}
      <p className="text-sm text-ink-muted">Dosis positiva con hasta seis decimales. Puedes usar coma o punto.</p>
      <label className={etiqueta}>Motivo (opcional)
        <textarea className={campo} rows={2} value={motivo} onChange={(e) => { setMotivo(e.target.value); setResultado(null); }} />
      </label>
    </fieldset>
    <Aviso resultado={resultado} alta={!!tipos} />
    {tratamiento && (resultado?.estado === 409 || resultado?.incierto) && <section className="space-y-3 rounded-lg border border-outline-soft bg-white p-3">
      <button type="button" className={secundario} disabled={procesando} onClick={comparar}>Consultar receta vigente</button>
      {consulta && <p role="alert">{consulta} <button type="button" className="visual-focus underline" onClick={() => window.location.reload()}>Actualizar detalle</button></p>}
      {remota && <>
        <h3 role="status" className="visual-heading">Versión vigente {remota.numero} · compara con tu borrador</h3>
        <DatosReceta receta={remota} borrador={new Map(lineas.map((p) => [p.id, p.dosis + ' ' + unidad(p)]))} />
        {lineas.filter((p) => !remota.productos.some((v) => v.producto_id === p.id)).map((p) =>
          <p key={p.id} className="text-sm">Solo en el borrador · {p.nombre} · {p.dosis} {unidad(p)}</p>)}
        {!resultado.incierto && <button type="button" className={secundario} onClick={() => {
          setBase(remota);
          setRemota(undefined);
          setResultado({ ok: true, mensaje: 'Borrador conservado. Revisa todos los productos y dosis antes de publicar.' });
        }}>Usar esta versión como base y conservar mi borrador</button>}
      </>}
    </section>}
    <button className={primario} disabled={procesando || bloqueado || lineas.length === 0}>
      {procesando ? 'Procesando…' : tratamiento ? 'Publicar receta' : 'Crear y activar tratamiento'}
    </button>
  </form>;
}
