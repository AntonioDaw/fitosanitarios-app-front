'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { buscarTratamientosV2, consultarElegibilidad, previsualizarAplicacion, registrarAplicacionV2 } from '@/app/lib/aplicaciones/v2-acciones';
import { instantesMadrid } from '@/app/lib/aplicaciones/v2-esquemas';
import type { Elegibilidad, ParcelaElegible, Previsualizacion, ReferenciaReceta, Respuesta, TratamientoV2 } from '@/app/lib/aplicaciones/v2-tipos';
import type { Pagina } from '@/app/lib/inventario/v2-types';
import { botonFormulario, MensajeFormulario } from '../inventario/FormularioV2';
import ResumenV2 from './ResumenV2';

type Seleccion = { parcela: ParcelaElegible; sectores: number[]; agua: string };
const campo = 'border rounded p-2';

export default function RegistroV2({ hoy, tratamientos }: { hoy: string; tratamientos: Pagina<TratamientoV2> }) {
  const router = useRouter();
  const ocupado = useRef(false);
  const enviado = useRef(false);
  const [envioConfirmado, setEnvioConfirmado] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [resultado, setResultado] = useState<Respuesta<unknown> | null>(null);
  const [catalogo, setCatalogo] = useState(tratamientos);
  const [buscarTratamiento, setBuscarTratamiento] = useState('');
  const [tratamiento, setTratamiento] = useState<TratamientoV2>();
  const [fecha, setFecha] = useState(hoy);
  const [hora, setHora] = useState('');
  const [offset, setOffset] = useState('');
  const [version, setVersion] = useState<number>();
  const [versiones, setVersiones] = useState<ReferenciaReceta[]>([]);
  const [buscarParcela, setBuscarParcela] = useState('');
  const [territorio, setTerritorio] = useState<Elegibilidad>();
  const [seleccion, setSeleccion] = useState<Seleccion[]>([]);
  const [observaciones, setObservaciones] = useState('');
  const [previsualizacion, setPrevisualizacion] = useState<Previsualizacion>();
  const [incierta, setIncierta] = useState(false);

  const instantes = instantesMadrid(fecha, hora);
  const realizada = instantes.length === 1 ? instantes[0] : instantes.find((instante) => instante.endsWith(offset) && offset);
  const vigencia = { tratamiento_id: tratamiento?.id, fecha_realizacion: fecha, realizada_en: realizada, version_id: version };
  function entrada() {
    return { ...vigencia, observaciones, parcelas: seleccion.map(({ parcela, sectores, agua }) => ({
      parcela_id: parcela.id, sectores_ids: sectores, litros_agua: agua,
      cobertura: parcela.cobertura_completa && sectores.length === parcela.sectores.length ? 'completa' : 'parcial',
    })) };
  }

  function cambiarVigencia({ cambiarTratamiento = false, conservarVersiones = false } = {}) {
    setTerritorio(undefined);
    setPrevisualizacion(undefined);
    setResultado(null);
    if (cambiarTratamiento) setSeleccion([]);
    if (!conservarVersiones) { setVersion(undefined); setVersiones([]); }
  }
  function recibirError(r: Respuesta<unknown>) {
    setResultado(r);
    if (r.versiones?.length) setVersiones(r.versiones);
  }

  async function ejecutar(tarea: () => Promise<void>, confirmacion = false) {
    if (ocupado.current || enviado.current) return;
    ocupado.current = true;
    setProcesando(true);
    try { await tarea(); }
    catch {
      setResultado({ ok: false, mensaje: 'No se recibió confirmación. Comprueba la conexión.' });
      if (confirmacion) setIncierta(true);
    } finally { ocupado.current = false; setProcesando(false); }
  }

  function buscar(page: number) {
    void ejecutar(async () => {
      const r = await buscarTratamientosV2(buscarTratamiento, page);
      if (r.datos) setCatalogo(r.datos);
      else recibirError(r);
    });
  }
  function buscarTerritorio(page: number) {
    void ejecutar(async () => {
      if (hora && !realizada) { setResultado({ ok: false, mensaje: 'Indica una hora válida y su desplazamiento si se repite.' }); return; }
      const r = await consultarElegibilidad(vigencia, buscarParcela, page);
      if (r.datos) { setTerritorio(r.datos); setResultado(null); }
      else recibirError(r);
    });
  }
  function actualizar(id: number, cambios: Partial<Seleccion>) {
    setPrevisualizacion(undefined);
    setSeleccion((actual) => actual.map((item) => item.parcela.id === id ? { ...item, ...cambios } : item));
  }
  function revisar() {
    void ejecutar(async () => {
      setPrevisualizacion(undefined);
      const r = await previsualizarAplicacion(entrada());
      if (r.datos) { setResultado(null); setPrevisualizacion(r.datos); }
      else recibirError(r);
    });
  }
  function confirmar() {
    if (!previsualizacion || incierta || !window.confirm('¿Registrar esta aplicación como pendiente de aprobación?')) return;
    void ejecutar(async () => {
      const r = await registrarAplicacionV2(entrada(), previsualizacion.huella_previsualizacion);
      setPrevisualizacion(undefined);
      if (r.datos) {
        enviado.current = true;
        setEnvioConfirmado(true);
        router.push(`/dashboard/aplicaciones/${r.datos.id}`);
      } else {
        recibirError(r);
        if (r.incierto) setIncierta(true);
      }
    }, true);
  }

  const opciones = tratamiento && !catalogo.data.some((item) => item.id === tratamiento.id) ? [tratamiento, ...catalogo.data] : catalogo.data;
  return <div className="space-y-4">
    <MensajeFormulario resultado={resultado} />
    {Object.values(resultado?.errores ?? {}).flat().map((error, i) => <p key={i} className="text-sm text-red-800">{error}</p>)}
    {incierta && <p>La confirmación puede haberse completado. Consulta <Link href="/dashboard/aplicaciones" className="underline" target="_blank">las aplicaciones registradas</Link> antes de iniciar otro registro.</p>}
    <fieldset disabled={procesando || incierta || envioConfirmado} className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <label className="grid gap-1">Fecha de realización <input type="date" max={hoy} className={campo} value={fecha} onChange={(e) => { setFecha(e.target.value); setOffset(''); cambiarVigencia(); }} /></label>
        <label className="grid gap-1">Hora real en Madrid (si la conoces) <input type="time" className={campo} value={hora} onChange={(e) => { setHora(e.target.value); setOffset(''); cambiarVigencia(); }} /></label>
        {hora && instantes.length === 0 && <p role="alert">La hora indicada no existe en Madrid para esta fecha.</p>}
        {instantes.length > 1 && <label className="grid gap-1">Desplazamiento horario <select className={campo} value={offset} onChange={(e) => { setOffset(e.target.value); cambiarVigencia(); }}>
          <option value="">Selecciona el instante</option><option value="+02:00">Primera ocurrencia (+02:00)</option><option value="+01:00">Segunda ocurrencia (+01:00)</option>
        </select></label>}
      </div>
      <section className="rounded border p-3 space-y-3">
        <h2 className="font-semibold">Tratamiento y receta</h2>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="grid gap-1">Buscar tratamiento <input className={campo} value={buscarTratamiento} onChange={(ev) => setBuscarTratamiento(ev.target.value)} /></label>
          <button type="button" className={botonFormulario} onClick={() => buscar(1)}>Buscar tratamientos</button>
          <button type="button" className="underline disabled:opacity-50" disabled={catalogo.pagination.current_page <= 1} onClick={() => buscar(catalogo.pagination.current_page - 1)}>Tratamientos anteriores</button>
          <button type="button" className="underline disabled:opacity-50" disabled={catalogo.pagination.current_page >= catalogo.pagination.last_page} onClick={() => buscar(catalogo.pagination.current_page + 1)}>Tratamientos siguientes</button>
        </div>
        <label className="grid gap-1">Tratamiento <select className={campo} value={tratamiento?.id ?? ''} onChange={(e) => {
          setTratamiento(opciones.find(({ id }) => id === Number(e.target.value))); cambiarVigencia({ cambiarTratamiento: true });
        }}>
          <option value="">Selecciona un tratamiento</option>
          {opciones.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.descripcion}{opcion.estado === 2 ? ' (finalizado)' : ''}</option>)}
        </select></label>
        {tratamiento?.finalizado_en && <p>Fin de vigencia: {new Date(tratamiento.finalizado_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}.</p>}
        {versiones.length > 0 && <label className="grid gap-1">Versión de receta aplicable <select className={campo} value={version ?? ''} onChange={(e) => {
          setVersion(Number(e.target.value) || undefined); cambiarVigencia({ conservarVersiones: true });
        }}>
          <option value="">Selecciona la versión o indica la hora</option>
          {versiones.map((item) => <option key={item.id} value={item.id}>Versión {item.numero} · {new Date(item.vigente_desde).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</option>)}
        </select></label>}
        {territorio && <p>Receta aplicable: versión {territorio.version.numero}.</p>}
      </section>
      <section className="rounded border p-3 space-y-3">
        <h2 className="font-semibold">Parcelas y sectores</h2>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="grid gap-1">Buscar parcela <input className={campo} value={buscarParcela} onChange={(e) => setBuscarParcela(e.target.value)} /></label>
          <button type="button" className={botonFormulario} disabled={!tratamiento || !fecha} onClick={() => buscarTerritorio(1)}>Consultar parcelas compatibles</button>
        </div>
        {territorio && <>
          {territorio.data.length === 0 && <p>No se encontraron parcelas con sectores compatibles.</p>}
          {territorio.data.map((parcela) => <button key={parcela.id} type="button" className="mr-3 underline disabled:opacity-50"
            disabled={seleccion.length >= 50 || seleccion.some((item) => item.parcela.id === parcela.id)}
            onClick={() => { setSeleccion([...seleccion, { parcela, sectores: [], agua: '' }]); setPrevisualizacion(undefined); }}>Añadir {parcela.nombre}</button>)}
          <nav className="flex flex-wrap gap-3" aria-label="Páginas de parcelas">
            <button type="button" className="underline disabled:opacity-50" disabled={territorio.pagination.current_page <= 1} onClick={() => buscarTerritorio(territorio.pagination.current_page - 1)}>Parcelas anteriores</button>
            <span>Página {territorio.pagination.current_page} de {territorio.pagination.last_page}</span>
            <button type="button" className="underline disabled:opacity-50" disabled={territorio.pagination.current_page >= territorio.pagination.last_page} onClick={() => buscarTerritorio(territorio.pagination.current_page + 1)}>Parcelas siguientes</button>
          </nav>
        </>}
        {seleccion.map(({ parcela, sectores, agua }) => <fieldset key={parcela.id} className="border rounded p-3 space-y-2">
          <legend>{parcela.nombre}</legend>
          {parcela.cobertura_completa && <button type="button" className="underline" onClick={() => actualizar(parcela.id, { sectores: parcela.sectores.map((sector) => sector.id) })}>Seleccionar parcela completa</button>}
          {parcela.sectores.map((sector) => <label key={sector.id} className="block">
            <input type="checkbox" disabled={!sector.compatible} checked={sectores.includes(sector.id)} onChange={(e) => actualizar(parcela.id, {
              sectores: e.target.checked ? [...sectores, sector.id] : sectores.filter((id) => id !== sector.id),
            })} /> Sector {sector.numero_sector}{!sector.compatible && (sector.plantado ? ' · cultivo incompatible' : ' · vacío')}
          </label>)}
          <label className="grid gap-1">Litros de agua en {parcela.nombre} <input inputMode="decimal" className={campo} value={agua} onChange={(event) => actualizar(parcela.id, { agua: event.target.value })} /></label>
          <button type="button" className="underline" onClick={() => { setSeleccion(seleccion.filter((item) => item.parcela.id !== parcela.id)); setPrevisualizacion(undefined); }}>Quitar parcela</button>
        </fieldset>)}
      </section>
      <label className="grid gap-1">Observaciones (opcional) <textarea className={campo} maxLength={4000} value={observaciones} onChange={(e) => { setObservaciones(e.target.value); setPrevisualizacion(undefined); }} /></label>
      <button type="button" className={botonFormulario} disabled={!seleccion.length} onClick={revisar}>{procesando ? 'Procesando…' : 'Previsualizar consumos'}</button>
      {previsualizacion && <section className="rounded border p-4 space-y-3" aria-label="Previsualización">
        <h2 className="font-semibold">{tratamiento?.descripcion} · receta {previsualizacion.version.numero}</h2>
        <ResumenV2 datos={previsualizacion} nombres={seleccion.map(({ parcela }) => parcela)} />
        <p>La aplicación quedará pendiente. El inventario se descontará al aprobarla.</p>
        <button type="button" className={botonFormulario} onClick={confirmar}>Confirmar registro</button>
      </section>}
    </fieldset>
  </div>;
}
