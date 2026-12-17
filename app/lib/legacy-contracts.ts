import { z } from 'zod';

export const userResource = z.object({
  id: z.number().int().positive(), name: z.string(), email: z.string(),
  role: z.enum(['Administrador', 'Trabajador', 'admin', 'user']),
  activo: z.boolean().optional(),
});

export const parcelaResource = z.object({
  id: z.number().int().positive(), nombre: z.string(), numero_parcela: z.union([z.string(), z.number()]),
  area: z.union([z.string(), z.number()]).optional(), n_sectores: z.number().int().nonnegative(),
  sectors: z.array(z.object({
    id: z.number().int().positive(), numero_sector: z.union([z.string(), z.number()]),
    esta_plantado: z.boolean(),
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
  esta_plantado: z.boolean(),
});

export function pageResource<T>(item: z.ZodType<T>) {
  return z.object({
    data: z.array(item),
    pagination: z.object({ last_page: z.number().int().positive() }),
  });
}
