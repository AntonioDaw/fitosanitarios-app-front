export interface Parcela {
  id: number;
  numero_parcela: string | number;
  nombre: string;
  area?: string | number | null;
  activo: boolean;
  ultimo_cambio_estado: CambioEstado | null;
  n_sectores: number;
  sectors: {
    id: number;
    numero_sector: string | number;
    esta_plantado: boolean;
    activo: boolean;
    disponible: boolean;
    cultivo_actual: { id: number; nombre: string } | null;
    cultivo_ambiguo: boolean;
    ultimo_cambio_estado: CambioEstado | null;
  }[];
}

export interface Sector {
  id: number;
  numero_sector: string | number;
  parcela_nombre: string;
  numero_parcela: string | number;
  esta_plantado: boolean;
  parcela_id: number;
  activo: boolean;
  disponible: boolean;
  cultivo_actual: { id: number; nombre: string } | null;
  cultivo_ambiguo: boolean;
  ultimo_cambio_estado: CambioEstado | null;
}

export interface CambioEstado {
  id: number;
  accion: 'desactivacion' | 'reactivacion';
  motivo: string | null;
  ocurrido_en: string;
  actor: { id: number; nombre: string };
}

export interface Cultivo {
  id: number;
  nombre: string;
  icono_url: string;
  tipo: string;
  tipo_id: number;
  esta_plantado: boolean;
}

export interface Tipo {
  id: number;
  nombre: string;
  icono_url: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'Administrador' | 'Trabajador' | 'admin' | 'user';
  activo?: boolean;
}
