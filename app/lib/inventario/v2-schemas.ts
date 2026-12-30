import { z } from 'zod';

export const unidadBase = z.enum(['l', 'kg'], { error: 'Selecciona litros o kilogramos.' });
export type UnidadBase = z.infer<typeof unidadBase>;

const decimalEntrada = z.string().trim().regex(/^\d+(?:[.,]\d+)?$/, 'Introduce un número decimal válido.');
function decimalExacto(valor: string) {
  const [entero, fraccion = ''] = valor.replace(',', '.').split('.');
  const decimales = fraccion.replace(/0+$/, '');
  return (entero.replace(/^0+(?=\d)/, '') || '0') + (decimales ? `.${decimales}` : '');
}
function decimal(enteros: number, precision: number) {
  return decimalEntrada.transform(decimalExacto).pipe(z.string().regex(
    new RegExp(`^\\d{1,${enteros}}(?:\\.\\d{1,${precision}})?$`),
    `Admite hasta ${enteros} cifras enteras y ${precision} decimales.`,
  ));
}

/** Convierte ml o g a la unidad base desplazando la coma sin redondear. */
export function cantidadBase(valor: string, escala: 'base' | 'milesima'): string {
  const normal = decimalExacto(valor);
  if (escala === 'base') return normal;
  const [entero, fraccion = ''] = normal.split('.');
  const digitos = entero.padStart(4, '0');
  return decimalExacto(`${digitos.slice(0, -3)}.${digitos.slice(-3)}${fraccion}`);
}

const textoOpcional = (max: number) => z.string().trim().max(max).transform((valor) => valor || null);
const fecha = z.string().date('Introduce una fecha válida.');
const fechaOpcional = z.union([fecha, z.literal('')]).transform((valor) => valor || null);
export const identificador = z.string().regex(/^[1-9]\d*$/, 'Selecciona una opción.').transform(Number).pipe(z.number().int().safe());
export const unidadSchema = z.object({ unidad_base: unidadBase });
export const minimoSchema = z.object({
  stock_minimo: z.union([z.literal(''), decimal(12, 6)]).transform((valor) => valor || null),
});
// MySQL y Laravel cuentan caracteres Unicode. String.length cuenta unidades UTF-16.
export const usoProducto = z.string({ error: 'El uso debe ser texto.' }).trim()
  .refine(valor => Array.from(valor).length <= 255, 'El uso admite hasta 255 caracteres.');
export const productoDatos = z.object({
  nombre: z.string().trim().min(1, 'Introduce un nombre.').max(255).regex(/^[0-9a-zA-ZÀ-ÿ\s]+$/, 'Usa letras, números y espacios.'),
  sustancia_activa: z.string().trim().min(1, 'Introduce la sustancia activa.').max(255).regex(/^[a-zA-Z0-9À-ÿ\s,.-]+$/, 'Revisa los caracteres de la sustancia activa.'),
  presentacion: z.enum(['', 'polvo', 'grano', 'liquido']).transform((valor) => valor || null),
  uso: usoProducto.transform(valor => valor || null),
  precio: decimal(8, 2),
});
export const productoAlta = productoDatos.extend(unidadSchema.shape).superRefine(({ presentacion, unidad_base }, ctx) => {
  if (presentacion && (presentacion === 'liquido') !== (unidad_base === 'l')) {
    ctx.addIssue({ code: 'custom', path: ['unidad_base'], message: 'Usa litros para líquidos y kilogramos para sólidos.' });
  }
});
export const caducidadSchema = z.object({
  caduca_el: fechaOpcional,
  caducidad_version: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().safe()),
  motivo: z.string().trim().min(1, 'Indica el motivo de la rectificación.').max(4000),
});
export const recepcionSchema = z.object({
  producto_id: identificador,
  proveedor_id: identificador,
  numero_lote: z.string().trim().min(1, 'Indica el número de lote.').max(100),
  cantidad: decimalEntrada,
  escala: z.enum(['base', 'milesima']),
  precio_total: decimal(18, 2),
  fecha_adquisicion: fecha,
  caducidad: fechaOpcional,
  observaciones: textoOpcional(4000),
}).transform(({ cantidad, escala, ...datos }, ctx) => {
  const resultado = decimal(12, 6).safeParse(cantidadBase(cantidad, escala));
  if (!resultado.success || resultado.data === '0') {
    ctx.addIssue({ code: 'custom', path: ['cantidad'], message: 'La cantidad base debe ser positiva, con hasta 12 cifras enteras y 6 decimales.' });
    return z.NEVER;
  }
  return { ...datos, cantidad: resultado.data, moneda: 'EUR' as const };
});
