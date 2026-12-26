import { z } from 'zod';

export const cambioEstadoResource = z.object({
  id: z.number().int().positive(), accion: z.enum(['desactivacion', 'reactivacion']),
  motivo: z.string().nullable(), ocurrido_en: z.string(),
  actor: z.object({ id: z.number().int().positive(), nombre: z.string() }),
});
export const cultivoActualResource = z.object({ id: z.number().int().positive(), nombre: z.string() });

export const userResource = z.object({
  id: z.number().int().positive(), name: z.string(), email: z.string(),
  role: z.enum(['Administrador', 'Trabajador', 'admin', 'user']),
  activo: z.boolean().optional(),
});

export const parcelaResource = z.object({
  id: z.number().int().positive(), nombre: z.string(), numero_parcela: z.union([z.string(), z.number()]),
  area: z.union([z.string(), z.number()]).nullable().optional(), n_sectores: z.number().int().nonnegative(),
  activo: z.boolean(), ultimo_cambio_estado: cambioEstadoResource.nullable(),
  sectors: z.array(z.object({
    id: z.number().int().positive(), numero_sector: z.union([z.string(), z.number()]),
    esta_plantado: z.boolean(), activo: z.boolean(), disponible: z.boolean(),
    cultivo_actual: cultivoActualResource.nullable(), cultivo_ambiguo: z.boolean(),
    ultimo_cambio_estado: cambioEstadoResource.nullable(),
  })),
});

export const cultivoResource = z.object({
  id: z.number().int().positive(), nombre: z.string(), icono_url: z.string(),
  tipo: z.string(), tipo_id: z.number().int().positive(), esta_plantado: z.boolean(),
});

export const tipoResource = z.object({
  id: z.number().int().positive(), nombre: z.string(), icono_url: z.string(),
});

export const sectorResource = z.object({
  id: z.number().int().positive(), numero_sector: z.union([z.string(), z.number()]),
  numero_parcela: z.union([z.string(), z.number()]), parcela_nombre: z.string(),
  parcela_id: z.number().int().positive(), esta_plantado: z.boolean(),
  activo: z.boolean(), disponible: z.boolean(), cultivo_actual: cultivoActualResource.nullable(),
  cultivo_ambiguo: z.boolean(), ultimo_cambio_estado: cambioEstadoResource.nullable(),
});

export function pageResource<T>(item: z.ZodType<T>) {
  return z.object({
    data: z.array(item),
    pagination: z.object({ last_page: z.number().int().positive() }),
  });
}
