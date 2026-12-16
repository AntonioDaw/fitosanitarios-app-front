import { z } from 'zod';

const entrada = /^\d{1,12}(?:[.,]\d{1,6})?$/;
export function normalizarCantidad(texto: string): string {
  return texto.trim().replace(',', '.').replace(/^0+(?=\d)/, '');
}
function microunidades(texto: string) {
  const [entero, fraccion = ''] = normalizarCantidad(texto).split('.');
  return BigInt(entero + fraccion.padEnd(6, '0'));
}
export function diferenciaFisica(encontrada: string, registrada: string): string | null {
  if (!entrada.test(encontrada.trim()) || !entrada.test(registrada.trim())) return null;
  const delta = microunidades(encontrada) - microunidades(registrada);
  const negativa = delta < BigInt(0);
  const digitos = (negativa ? -delta : delta).toString().padStart(7, '0');
  return `${negativa ? '-' : ''}${digitos.slice(0, -6)}.${digitos.slice(-6)}`;
}

const cantidad = z.string().trim().regex(entrada, 'Indica una cantidad con hasta seis decimales.').transform(normalizarCantidad);
const id = z.number().int().safe().positive();
const motivo = z.string().trim().min(1, 'Indica un motivo.').max(4000);
export const operaciones = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('ajuste'), motivo, existencia_fisica: cantidad, saldo_version: z.number().int().safe().nonnegative(),
    adquisicion_id: id.optional(), coste_unitario: cantidad.optional() }),
  z.object({ tipo: z.literal('baja_lote'), motivo, cantidad: cantidad.refine((valor) => /[1-9]/.test(valor), 'La cantidad debe ser positiva.').optional() }),
  z.object({ tipo: z.literal('baja_producto'), motivo }),
]);
export type TipoOperacion = z.input<typeof operaciones>['tipo'];

export const tiposMovimiento = {
  adquisicion: 'Entrada por adquisición', aprobacion: 'Consumo por aplicación', anulacion: 'Reintegro por anulación',
  ajuste: 'Ajuste', baja_lote: 'Baja por lote', baja_producto: 'Baja por producto',
};
export function etiquetaMovimiento(tipo: string, cantidad: string) {
  if (tipo === 'ajuste') return cantidad.startsWith('-') ? 'Ajuste negativo' : 'Ajuste positivo';
  return tiposMovimiento[tipo as keyof typeof tiposMovimiento] ?? tipo;
}
