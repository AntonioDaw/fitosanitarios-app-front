'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { consultarProveedoresRecepcion } from '@/app/lib/inventario/v2-actions';
import { conservarRecepcion, recuperarRecepcion, type RecepcionPendiente } from '@/app/lib/inventario/recepcion-borrador';
import type { Pagina, Proveedor, ResultadoFormulario } from '@/app/lib/inventario/v2-types';
import type { UnidadBase } from '@/app/lib/inventario/v2-schemas';
import { botonFormulario, CamposFormulario, MensajeFormulario, type Campo } from './FormularioV2';

export default function RecepcionForm({ cuenta, producto, unidad, hoy, proveedores, action }: {
  cuenta: string;
  producto: number;
  unidad: UnidadBase;
  hoy: string;
  proveedores: Pagina<Proveedor>;
  action: (clave: string, formulario: FormData) => Promise<ResultadoFormulario>;
}) {
  const claveLocal = `inventario-recepcion-v2:${cuenta}:${producto}`;
  const router = useRouter();
  const enCurso = useRef(false);
  const [disponible, setDisponible] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const [datos, setDatos] = useState({ fecha_adquisicion: hoy, escala: 'base' } as Record<string, string>);
  const [confirmacionPendiente, setConfirmacionPendiente] = useState<RecepcionPendiente | null>(null);
  const [resultado, setResultado] = useState<ResultadoFormulario | null>(null);
  const [pagina, setPagina] = useState(proveedores);
  const [cargandoProveedores, setCargandoProveedores] = useState(false);
  const [errorProveedores, setErrorProveedores] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const texto = sessionStorage.getItem(claveLocal);
        if (texto) {
          const borrador = recuperarRecepcion(texto);
          setConfirmacionPendiente(borrador);
          setDatos(borrador.valores);
        }
        setDisponible(true);
      } catch {
        setResultado({ ok: false, mensaje: 'No se pudo recuperar el registro local. Revisa el historial antes de volver a registrar esta recepción.' });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [claveLocal]);

  const opciones: [string, string][] = pagina.data.map(({ id, nombre }) => [String(id), nombre]);
  if (datos.proveedor_id && !opciones.some(([id]) => id === datos.proveedor_id)) {
    opciones.unshift([datos.proveedor_id, datos.proveedor_nombre || `Proveedor #${datos.proveedor_id}`]);
  }
  const unidadMenor = unidad === 'l' ? 'ml' : 'g';
  const campos: Campo[] = [
    { nombre: 'proveedor_id', titulo: 'Proveedor', opciones, requerido: true },
    { nombre: 'numero_lote', titulo: 'Número de lote', max: 100, requerido: true },
    { nombre: 'fecha_adquisicion', titulo: 'Fecha de adquisición', tipo: 'date', requerido: true },
    { nombre: 'escala', titulo: 'Unidad de la cantidad', opciones: [['base', unidad], ['milesima', unidadMenor]], requerido: true },
    { nombre: 'cantidad', titulo: 'Cantidad adquirida', tipo: 'decimal', requerido: true },
    { nombre: 'precio_total', titulo: 'Precio total (EUR)', tipo: 'decimal', requerido: true },
    { nombre: 'caducidad', titulo: 'Caducidad (opcional)', tipo: 'date' },
    { nombre: 'observaciones', titulo: 'Observaciones (opcional)', tipo: 'textarea', max: 4000 },
  ];

  async function cambiarPagina(destino: number) {
    setCargandoProveedores(true);
    setErrorProveedores(false);
    try {
      const siguiente = await consultarProveedoresRecepcion(destino);
      if (!siguiente) throw new Error('Página no disponible.');
      setPagina(siguiente);
    } catch {
      setErrorProveedores(true);
    } finally {
      setCargandoProveedores(false);
    }
  }

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enCurso.current || !disponible) return;
    enCurso.current = true;
    setPendiente(true);
    try {
      const borrador = confirmacionPendiente ?? { clave: crypto.randomUUID(), valores: datos };
      sessionStorage.setItem(claveLocal, JSON.stringify(borrador));
      setConfirmacionPendiente(borrador);
      const formulario = new FormData();
      for (const campo of campos) formulario.set(campo.nombre, borrador.valores[campo.nombre] ?? '');
      const respuesta = await action(borrador.clave, formulario);
      setResultado(respuesta);
      if (!conservarRecepcion(respuesta, Boolean(confirmacionPendiente))) {
        sessionStorage.removeItem(claveLocal);
        setConfirmacionPendiente(null);
      }
      if (respuesta.ok) {
        setDatos({ fecha_adquisicion: hoy, escala: 'base' });
        router.refresh();
      }
    } catch {
      setResultado({ ok: false, incierto: true, mensaje: 'No se pudo confirmar la recepción. Si ya hay un envío pendiente, reinténtalo desde aquí.' });
    } finally {
      enCurso.current = false;
      setPendiente(false);
    }
  }

  return <form onSubmit={enviar} className="space-y-4">
    <MensajeFormulario resultado={resultado} />
    {confirmacionPendiente && <p role="status">Conservamos los datos y la clave del envío pendiente. Reintenta para confirmar el resultado.</p>}
    <fieldset disabled={pendiente || !disponible || Boolean(confirmacionPendiente)} className="space-y-3">
      <div className="flex flex-wrap gap-3 items-center">
        <span>Proveedores activos · página {pagina.pagination.current_page} de {pagina.pagination.last_page}</span>
        <button type="button" className="underline disabled:opacity-40" disabled={cargandoProveedores || pagina.pagination.current_page <= 1}
          onClick={() => void cambiarPagina(pagina.pagination.current_page - 1)}>Página anterior de proveedores</button>
        <button type="button" className="underline disabled:opacity-40" disabled={cargandoProveedores || pagina.pagination.current_page >= pagina.pagination.last_page}
          onClick={() => void cambiarPagina(pagina.pagination.current_page + 1)}>Siguiente página de proveedores</button>
      </div>
      {errorProveedores && <p role="alert">No se pudo cargar esa página de proveedores.</p>}
      <CamposFormulario campos={campos} valores={datos} errores={resultado?.errores}
        onChange={(nombre, valor) => setDatos((prev) => nombre === 'proveedor_id'
          ? { ...prev, proveedor_id: valor, proveedor_nombre: opciones.find(([id]) => id === valor)?.[1] ?? '' }
          : { ...prev, [nombre]: valor })} />
    </fieldset>
    {resultado?.codigo === 'CLAVE_IDEMPOTENCIA_REUTILIZADA'
      ? <button type="button" className={botonFormulario} onClick={() => {
        if (window.confirm('¿Has revisado el historial y confirmado que quieres iniciar una adquisición distinta?')) {
          sessionStorage.removeItem(claveLocal);
          setConfirmacionPendiente(null);
          setResultado(null);
          setDatos({ fecha_adquisicion: hoy, escala: 'base' });
        }
      }}>Iniciar otra recepción tras revisar el historial</button>
      : <button className={botonFormulario} disabled={pendiente || !disponible}>
        {pendiente ? 'Enviando…' : confirmacionPendiente ? 'Confirmar mediante reintento' : 'Registrar recepción'}
      </button>}
  </form>;
}
