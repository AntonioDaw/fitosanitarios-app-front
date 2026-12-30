import type { Campo } from '../inventario/FormularioV2';
import type { ProductoCatalogo } from '@/app/lib/inventario/v2-types';

export const unidades: [string, string][] = [['l', 'Litros (L)'], ['kg', 'Kilogramos (kg)']];

export function camposProducto(producto?: ProductoCatalogo): Campo[] {
  return [
    { nombre: 'nombre', titulo: 'Nombre', valor: producto?.nombre, requerido: true, max: 255 },
    { nombre: 'sustancia_activa', titulo: 'Sustancia activa', valor: producto?.sustancia_activa, requerido: true, max: 255 },
    {
      nombre: 'presentacion', titulo: 'Presentación', valor: producto?.presentacion ?? '',
      opciones: [['liquido', 'Líquido'], ['polvo', 'Polvo'], ['grano', 'Grano']],
    },
    // maxLength recortaría al pegar antes de que el formulario pueda explicar el límite.
    { nombre: 'uso', titulo: 'Uso', valor: producto?.uso ?? '', tipo: 'textarea' },
    { nombre: 'precio', titulo: 'Precio de catálogo (EUR)', tipo: 'decimal', valor: producto?.precio?.toString(), requerido: true },
  ];
}
