'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { anularAplicacionV2, aprobarAplicacionV2, consultarEstadoAplicacion, consultarRevision, previsualizarAsignacionesV2 } from '@/app/lib/aplicaciones/v2-acciones';
import { prepararManual, validarManual, type BorradorManual, type ConsumoRevision, type LineaManual } from '@/app/lib/aplicaciones/revision-consumos';
import { estadosAplicacion, type AplicacionV2, type PropuestaManual, type Respuesta, type RevisionConsumo } from '@/app/lib/aplicaciones/v2-tipos';
import { botonFormulario, MensajeFormulario } from '../inventario/FormularioV2';
import PropuestaConsumo, { FaltantesPropuesta, formatoImportes } from './PropuestaConsumo';

const campo = 'border rounded p-2';

export default function ResolucionAplicacion({ aplicacion }: { aplicacion: AplicacionV2 }) {
  const router = useRouter();
  const ocupado = useRef(false);
  const numeroLinea = useRef(0);
  const [procesando, setProcesando] = useState(false);
  const [revision, setRevision] = useState<RevisionConsumo>();
  const [modo, setModo] = useState<'fifo' | 'manual'>('fifo');
  const [borrador, setBorrador] = useState<BorradorManual>({});
  const [confirmando, setConfirmando] = useState(false);
  const [requierePropuesta, setRequierePropuesta] = useState(true);
  const [resultado, setResultado] = useState<Respuesta<unknown> | null>(null);
  const [modalidad, setModalidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [incierta, setIncierta] = useState(false);
  const [verificada, setVerificada] = useState<AplicacionV2>();
  const [comparar, setComparar] = useState(false);
  const [valoracionManual, setValoracionManual] = useState<PropuestaManual>();

  const actual = verificada ?? aplicacion;
  const consumos: ConsumoRevision[] = aplicacion.parcelas.flatMap((parcela) => parcela.consumos.flatMap((consumo) =>
    consumo.consumo_id === undefined ? [] : [{
      id: consumo.consumo_id, parcela: parcela.parcela_id, producto: consumo.producto_id, cantidad: consumo.cantidad,
    }],
  ));
  const nombreProducto = (id: number) => aplicacion.productos.find((item) => item.producto_id === id)?.nombre ?? `Producto #${id}`;
  const manual = validarManual(consumos, revision?.lotes ?? [], borrador);
  const listo = Boolean(revision && !requierePropuesta && !incierta && consumos.length && (
    modo === 'manual' ? !manual.errores.length : !revision.propuesta.faltantes.length
  ));

  async function ejecutar(tarea: () => Promise<void>, escritura = false) {
    if (ocupado.current) return;
    ocupado.current = true;
    setProcesando(true);
    try { await tarea(); }
    catch {
      setResultado({ ok: false, mensaje: 'No se recibió confirmación. Comprueba el estado antes de continuar.' });
      if (escritura) setIncierta(true);
    } finally { ocupado.current = false; setProcesando(false); }
  }

  function cargar() {
    setConfirmando(false);
    setValoracionManual(undefined);
    void ejecutar(async () => {
      const r = await consultarRevision(actual.id, aplicacion.productos.map(({ producto_id }) => producto_id));
      if (r.datos) {
        setRevision(r.datos);
        setRequierePropuesta(false);
        setResultado(null);
      } else {
        setRequierePropuesta(true);
        setResultado(r);
      }
    });
  }

  function editar(consumo: number, clave: number, cambios: Partial<LineaManual>) {
    setConfirmando(false);
    setValoracionManual(undefined);
    setBorrador((previo) => ({
      ...previo, [consumo]: previo[consumo].map((linea) => linea.clave === clave ? { ...linea, ...cambios } : linea),
    }));
  }

  function cambiarModo(nuevo: 'fifo' | 'manual') {
    if (nuevo === 'manual' && Object.keys(borrador).length === 0 && revision) {
      setBorrador(prepararManual(revision.propuesta.asignaciones, () => ++numeroLinea.current));
    }
    setConfirmando(false);
    setValoracionManual(undefined);
    setModo(nuevo);
  }

  function revisarAprobacion() {
    if (!listo) return;
    if (modo === 'fifo') { setConfirmando(true); return; }
    void ejecutar(async () => {
      const resultado = await previsualizarAsignacionesV2(actual.id, { modo: 'manual', asignaciones: manual.asignaciones });
      if (!resultado.datos) { setResultado(resultado); return; }
      setValoracionManual(resultado.datos);
      if (resultado.datos.faltantes.length) {
        setResultado({ ok: false, estado: 409, mensaje: 'La selección tiene faltantes. Revisa los lotes antes de aprobar.', faltantes: resultado.datos.faltantes });
        return;
      }
      setResultado(null);
      setConfirmando(true);
    });
  }

  function completar(r: Respuesta<AplicacionV2>) {
    setResultado(r);
    setConfirmando(false);
    if (r.datos) {
      setVerificada(r.datos);
      router.refresh();
      return;
    }
    if (r.incierto) setIncierta(true);
    if (r.estado === 409 || r.incierto) setRequierePropuesta(true);
  }

  function aprobar() {
    if (!listo || !revision || actual.estado !== 'pendiente' || !confirmando || (modo === 'manual' && !valoracionManual)) return;
    void ejecutar(async () => {
      const respuesta = await aprobarAplicacionV2(actual.id, {
        modo, propuesta_id: modo === 'manual' ? valoracionManual!.propuesta_id : revision.propuesta.propuesta_id,
        ...(modo === 'manual' ? { asignaciones: manual.asignaciones, valoracion_id: valoracionManual!.valoracion_id } : {}),
      });
      if (respuesta.datos) setComparar(true);
      completar(respuesta);
    }, true);
  }

  function comprobar() {
    void ejecutar(async () => {
      const r = await consultarEstadoAplicacion(actual.id);
      if (!r.datos) { setResultado(r); return; }
      setVerificada(r.datos);
      setIncierta(false);
      setRequierePropuesta(true);
      setResultado({ ok: true, mensaje: `Estado comprobado: ${estadosAplicacion[r.datos.estado]}.` });
      router.refresh();
    });
  }

  function anular(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (actual.estado !== 'aprobada' || incierta || !modalidad || !motivo.trim()) return;
    const consecuencia = modalidad === 'con_reintegro'
      ? 'Las cantidades revertirán a las partidas originales.' : 'Las existencias permanecerán descontadas.';
    if (!window.confirm(`¿Confirmas la anulación de la aplicación #${actual.id}? ${consecuencia}`)) return;
    void ejecutar(async () => completar(await anularAplicacionV2(actual.id, { modalidad, motivo })), true);
  }

  const comprobarEstado = incierta || resultado?.codigo === 'ESTADO_APLICACION_INCOMPATIBLE' || resultado?.codigo === 'APROBACION_SIN_HISTORIAL';
  return <section className="space-y-4 rounded border p-4">
    <h2 className="text-lg font-semibold">Resolución administrativa</h2>
    <MensajeFormulario resultado={resultado} />
    {Object.values(resultado?.errores ?? {}).flat().map((error, indice) => <p key={indice} className="text-red-800 text-sm">{error}</p>)}
    {resultado?.faltantes && <FaltantesPropuesta faltantes={resultado.faltantes} nombreProducto={nombreProducto} />}
    {comprobarEstado && <div className="space-y-2">
      <p>Consulta el estado confirmado antes de intentar otra operación.</p>
      <button type="button" className={botonFormulario} disabled={procesando} onClick={comprobar}>Comprobar estado</button>
    </div>}
    {comparar && revision && actual.costes && <p>Valoración revisada {formatoImportes(modo === 'manual' && valoracionManual ? valoracionManual.costes.total : revision.propuesta.coste_estimado)} · Coste definitivo {formatoImportes(actual.costes.total)}.</p>}
    {actual.estado === 'pendiente' && <fieldset disabled={procesando || comprobarEstado} className="space-y-4">
      <button type="button" className={botonFormulario} onClick={cargar}>{revision ? 'Actualizar propuesta' : 'Consultar propuesta FIFO'}</button>
      {revision && <>
        <PropuestaConsumo revision={revision} aplicacion={aplicacion} consumos={consumos} />
        {requierePropuesta && <p className="text-amber-900">Actualiza la propuesta antes de volver a confirmar. Se conservará tu selección manual.</p>}
        <div className="flex flex-wrap gap-3">
          {modo === 'fifo'
            ? <button type="button" className={botonFormulario} onClick={() => cambiarModo('manual')}>Asignar lotes manualmente</button>
            : <button type="button" className={botonFormulario} onClick={() => {
              if (window.confirm('¿Descartar las asignaciones manuales y recuperar FIFO?')) { setBorrador({}); cambiarModo('fifo'); }
            }}>Recuperar propuesta FIFO</button>}
        </div>
        {modo === 'manual' && <div className="space-y-3">
          <p>Selecciona los lotes realmente usados. Laravel elige las partidas de cada lote por FIFO y previsualiza su coste antes de aprobar.</p>
          {consumos.map((consumo) => {
            const opciones = revision.lotes.filter((lote) => lote.producto_id === consumo.producto);
            const unidad = aplicacion.productos.find((p) => p.producto_id === consumo.producto)?.unidad_base;
            return <fieldset key={consumo.id} className="border rounded p-3 space-y-3">
              <legend>Parcela #{consumo.parcela} · {nombreProducto(consumo.producto)}</legend>
              <p>Necesaria {consumo.cantidad} {unidad} · Asignada {manual.asignadas[consumo.id]} · Pendiente {manual.pendientes[consumo.id]}</p>
              {!opciones.length && <p>Este producto carece de lotes con saldo utilizable.</p>}
              {(borrador[consumo.id] ?? []).map((linea) => <div key={linea.clave} className="flex items-end flex-wrap gap-3">
                <label className="grid gap-1">Lote <select className={campo} value={linea.lote} onChange={(e) => editar(consumo.id, linea.clave, { lote: e.target.value })}>
                  <option value="">Selecciona un lote</option>
                  {linea.lote && !opciones.some((lote) => String(lote.id) === linea.lote) && <option value={linea.lote}>Lote #{linea.lote} · ya no disponible</option>}
                  {opciones.map((lote) => <option key={lote.id} value={lote.id}>{lote.numero_lote} · {lote.stock_actual_utilizable} {unidad} · {lote.caducidad ?? 'Sin caducidad'}</option>)}
                </select></label>
                <label className="grid gap-1">Cantidad <input className={campo} inputMode="decimal" value={linea.cantidad} onChange={(e) => editar(consumo.id, linea.clave, { cantidad: e.target.value })} /></label>
                <button type="button" className="underline" onClick={() => {
                  setConfirmando(false); setValoracionManual(undefined); setBorrador({ ...borrador, [consumo.id]: borrador[consumo.id].filter((entrada) => entrada.clave !== linea.clave) });
                }}>Quitar lote</button>
              </div>)}
              <button type="button" className="underline disabled:opacity-50" disabled={!opciones.length} onClick={() => {
                setConfirmando(false); setValoracionManual(undefined); setBorrador({ ...borrador, [consumo.id]: [...(borrador[consumo.id] ?? []), { clave: ++numeroLinea.current, lote: '', cantidad: '' }] });
              }}>Añadir lote</button>
            </fieldset>;
          })}
          {!!manual.errores.length && <ul className="list-disc pl-5 text-amber-900">{manual.errores.map((error) => <li key={error}>{error}</li>)}</ul>}
        </div>}
        <button type="button" className={botonFormulario} disabled={!listo} onClick={revisarAprobacion}>Revisar aprobación</button>
        {confirmando && listo && <section className="border rounded p-3 space-y-3">
          <h3 className="font-semibold">Confirmar aplicación #{actual.id} · {modo === 'fifo' ? 'FIFO' : 'Asignación manual'}</h3>
          <p>Se descontarán los consumos a continuación. El movimiento de cada partida quedará en el historial.</p>
          <ul className="list-disc pl-5">{(modo === 'fifo' ? revision.propuesta.asignaciones : valoracionManual?.asignaciones ?? []).map((linea, index) => {
            const consumo = consumos.find((item) => item.id === linea.consumo_id);
            const lote = revision.lotes.find((item) => item.id === linea.lote_id);
            return <li key={index}>Parcela #{consumo?.parcela} · {nombreProducto(consumo?.producto ?? 0)} · {lote?.numero_lote ?? `lote #${linea.lote_id}`} · partida #{linea.partida_id} · {linea.cantidad} · {formatoImportes([linea])}</li>;
          })}</ul>
          <p>{modo === 'fifo' ? `Coste total estimado ${formatoImportes(revision.propuesta.coste_estimado)}`
            : `Coste total revisado ${formatoImportes(valoracionManual?.costes.total ?? [])}. Laravel volverá a valorar al aprobar.`}</p>
          {modo === 'manual' && valoracionManual && <ul className="list-disc pl-5">
            {valoracionManual.costes.por_producto.map((grupo) => <li key={`producto-${grupo.producto_id}`}>{nombreProducto(grupo.producto_id)} · {formatoImportes(grupo.importes)}</li>)}
            {valoracionManual.costes.por_parcela.map((grupo) => <li key={`parcela-${grupo.parcela_id}`}>Parcela #{grupo.parcela_id} · {formatoImportes(grupo.importes)}</li>)}
          </ul>}
          <div className="flex gap-3 flex-wrap">
            <button type="button" className={botonFormulario} onClick={aprobar}>Confirmar aprobación</button>
            <button type="button" className="underline" onClick={() => setConfirmando(false)}>Volver a la selección</button>
          </div>
        </section>}
      </>}
    </fieldset>}
    {actual.estado === 'aprobada' && <form onSubmit={anular}>
      <fieldset disabled={procesando || comprobarEstado} className="space-y-3">
        <legend className="font-semibold">Anular aplicación aprobada</legend>
        <p>Con reintegro, se corrige un consumo contabilizado incorrectamente y se devuelve a sus partidas. Sin reintegro, se conserva el descuento porque el producto se consumió físicamente.</p>
        <label className="grid gap-1">Modalidad de anulación <select className={campo} required value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
          <option value="">Selecciona una modalidad</option><option value="con_reintegro">Con reintegro</option><option value="sin_reintegro">Sin reintegro</option>
        </select></label>
        <label className="grid gap-1">Motivo de anulación <textarea className={campo} required maxLength={4000} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
        <button className={botonFormulario} disabled={!modalidad || !motivo.trim()}>Confirmar anulación</button>
      </fieldset>
    </form>}
  </section>;
}
