import type { AsignacionFIFO, AsignacionManual, Importe, LoteRevision } from './v2-tipos';

export type ConsumoRevision = { id: number; parcela: number; producto: number; cantidad: string };
export type LineaManual = { clave: number; lote: string; cantidad: string };
export type BorradorManual = Record<number, LineaManual[]>;

const cero = BigInt(0);

/** Representa hasta seis decimales en microunidades sin conversión a coma flotante. */
function microunidades(valor: string): bigint | null {
  const texto = valor.trim().replace(',', '.');
  if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(texto)) return null;
  const [entero, decimal = ''] = texto.split('.');
  return BigInt(entero + decimal.padEnd(6, '0'));
}

export function cantidadTexto(valor: bigint): string {
  const digitos = (valor < cero ? -valor : valor).toString().padStart(7, '0');
  return `${valor < cero ? '-' : ''}${digitos.slice(0, -6)}.${digitos.slice(-6)}`;
}

export function prepararManual(asignaciones: AsignacionFIFO[], clave: () => number): BorradorManual {
  const grupos: Record<number, Map<number, bigint>> = {};
  for (const linea of asignaciones) {
    const lotes = grupos[linea.consumo_id] ??= new Map();
    lotes.set(linea.lote_id, (lotes.get(linea.lote_id) ?? cero) + (microunidades(linea.cantidad) ?? cero));
  }
  return Object.fromEntries(Object.entries(grupos).map(([id, lotes]) => [
    id, [...lotes].map(([lote, cantidad]) => ({ clave: clave(), lote: String(lote), cantidad: cantidadTexto(cantidad) })),
  ]));
}

export function validarManual(consumos: ConsumoRevision[], lotes: LoteRevision[], borrador: BorradorManual) {
  const errores = new Set<string>();
  const disponibilidad = new Map(lotes.map((lote) => [lote.id, lote]));
  const totalPorLote = new Map<number, bigint>();
  const asignaciones: AsignacionManual[] = [];
  const pendientes: Record<number, string> = {};
  const asignadas: Record<number, string> = {};
  for (const consumo of consumos) {
    let asignada = cero;
    const usados = new Set<number>();
    for (const linea of borrador[consumo.id] ?? []) {
      const lote = disponibilidad.get(Number(linea.lote));
      const cantidad = microunidades(linea.cantidad);
      if (!lote || lote.producto_id !== consumo.producto || cantidad === null || cantidad <= cero) {
        errores.add('Cada línea necesita un lote utilizable del producto y una cantidad positiva de hasta seis decimales.');
        continue;
      }
      if (usados.has(lote.id)) {
        errores.add('Cada lote solo puede aparecer una vez por consumo.');
        continue;
      }
      usados.add(lote.id);
      asignada += cantidad;
      totalPorLote.set(lote.id, (totalPorLote.get(lote.id) ?? cero) + cantidad);
      asignaciones.push({ consumo_id: consumo.id, lote_id: lote.id, cantidad: cantidadTexto(cantidad) });
    }
    const pendiente = (microunidades(consumo.cantidad) ?? cero) - asignada;
    pendientes[consumo.id] = cantidadTexto(pendiente);
    asignadas[consumo.id] = cantidadTexto(asignada);
    if (pendiente !== cero) errores.add('Cada consumo debe quedar cubierto exactamente.');
  }
  for (const [id, cantidad] of totalPorLote) {
    const lote = disponibilidad.get(id);
    if (lote && cantidad > (microunidades(lote.stock_actual_utilizable) ?? cero)) {
      errores.add(`Las cantidades asignadas al lote ${lote.numero_lote} superan su saldo utilizable compartido.`);
    }
  }
  if (!consumos.length || asignaciones.length > 2000) errores.add('La selección admite hasta 2.000 asignaciones y requiere consumos.');
  return { errores: [...errores], asignaciones, pendientes, asignadas };
}

/** Suma importes que Laravel ya ha calculado, únicamente para subtotales de presentación. */
export function sumarImportes(lineas: Importe[]): Importe[] {
  const porMoneda = new Map<string, bigint>();
  for (const { moneda, coste } of lineas) {
    const [entero, centimos = ''] = coste.split('.');
    const valor = BigInt(entero + centimos.padEnd(2, '0'));
    porMoneda.set(moneda, (porMoneda.get(moneda) ?? cero) + valor);
  }
  return [...porMoneda].map(([moneda, valor]) => {
    const digitos = valor.toString().padStart(3, '0');
    return { moneda, coste: `${digitos.slice(0, -2)}.${digitos.slice(-2)}` };
  });
}
