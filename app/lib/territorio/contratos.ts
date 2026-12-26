import { z } from 'zod';

const id = z.number().int().positive().safe();
export const plantacion = z.object({
  parcela_id: id, cultivo_id: id, sector_ids: z.array(id).min(1).max(250),
}).refine(({ sector_ids }) => new Set(sector_ids).size === sector_ids.length, {
  path: ['sector_ids'], message: 'Selecciona sectores distintos.',
});
export const motivoDesactivacion = z.string().trim().min(1, 'Indica el motivo de desactivación.').max(4000);
export const motivoReactivacion = z.string().trim().max(4000);
export const resultadoPlantacion = z.object({ parcela_id: id, cultivo_id: id, sector_ids: z.array(id).min(1) });
export const resultadoDesplantacion = z.object({ sector_id: id, parcela_id: id, cultivo_id: id });
export const estadosTerritorio = ['activos', 'inactivos', 'todos'] as const;
export type EstadoTerritorio = typeof estadosTerritorio[number];

export function estadoTerritorio(valor: unknown): EstadoTerritorio {
  return estadosTerritorio.find((estado) => estado === valor) ?? 'activos';
}
