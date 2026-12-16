import type { UnidadBase } from './v2-schemas';

export interface Pagina<T> {
  data: T[];
  pagination: { current_page: number; last_page: number; total: number };
}

export interface ProductoCatalogo {
  id: number;
  nombre: string;
  sustancia_activa: string;
  presentacion: 'liquido' | 'grano' | 'polvo' | null;
  uso: string | null;
  precio: string | number | null;
  unidad_base: UnidadBase | null;
  estado: boolean | number;
}
export interface Proveedor {
  id: number;
  nombre: string;
  estado: 'activo' | 'inactivo';
}
export const estadosStock = {
  deficit_proyectado: 'Déficit proyectado',
  bajo_minimo_actual: 'Stock actual bajo mínimo',
  bajo_minimo_proyectado: 'Proyección bajo mínimo',
  ok: 'Suficiente',
  sin_minimo: 'Sin mínimo',
};
interface Valoracion {
  moneda: string;
  valor_fisico: string;
  valor_utilizable: string;
}
interface Saldo {
  id: number;
  unidad_base: UnidadBase;
  stock_fisico: string;
  stock_actual_utilizable: string;
  valoraciones?: Valoracion[];
}
export interface StockProducto extends Saldo {
  nombre: string;
  consumo_pendiente: string;
  stock_tras_aprobacion: string;
  stock_minimo: string | null;
  bajo_minimo_actual: boolean;
  estado_inventario: keyof typeof estadosStock;
}
export interface Lote extends Saldo {
  saldo_version?: number;
  numero_lote: string;
  caducado: boolean;
  caducidad: string | null;
  caducidad_version?: number;
}
export interface Partida {
  id: number;
  adquisicion_id: number | null;
  proveedor: string | null;
  fecha_fifo: string;
  cantidad_disponible: string;
  valor_disponible: string;
  coste_unitario_indicado: string | null;
  moneda: string;
}
export interface Adquisicion {
  id: number;
  proveedor: string;
  numero_lote: string;
  fecha_adquisicion: string;
  cantidad: string;
  unidad_base: UnidadBase;
  precio_total: string;
  coste_unitario: string;
  moneda: string;
  observaciones: string | null;
}
export interface Movimiento {
  lote_id: number;
  adquisicion_id: number | null;
  aplicacion_id: number | null;
  movimiento_revertido_id: number | null;
  id: number;
  actor_id: number;
  operacion_id: number;
  partida_id: number;
  tipo: string;
  ocurrida_en: string;
  numero_lote: string;
  cantidad_delta: string;
  unidad_base: UnidadBase;
  valor_delta: string;
  moneda: string;
  motivo: string | null;
}
export interface Rectificacion {
  id: number;
  actor_id: number;
  caducidad_anterior: string | null;
  caducidad_nueva: string | null;
  motivo: string;
  ocurrida_en: string;
}
export type ResultadoFormulario = {
  saldo?: { version: number; fisico: string };
  operacionId?: number | null;
  ok: boolean;
  mensaje: string;
  errores?: Record<string, string[] | undefined>;
  estado?: number;
  codigo?: string;
  incierto?: boolean;
  caducidad?: { fecha: string | null; version: number };
};
