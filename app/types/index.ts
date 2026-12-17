export interface Parcela {
  id: number;
  numero_parcela: string | number;
  nombre: string;
  area?: string | number;
  n_sectores: number;
  sectors: {
    id: number;
    numero_sector: string | number;
    esta_plantado: boolean;
  }[];
}

export interface Sector {
  id: number;
  numero_sector: string | number;
  parcela_nombre: string;
  numero_parcela: string | number;
  esta_plantado: boolean;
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
