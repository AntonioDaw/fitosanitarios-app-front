'use server';

import { z } from 'zod';
import { auth } from '@/auth';
import { confirmDelete, readBody, readData, responseError, userDeletePermission, validId, type DeleteResult } from './crud-responses';
import { cultivoResource, pageResource, parcelaResource, sectorResource, tipoResource, userResource } from './legacy-contracts';
import { requestLaravelWithAuth } from './laravel-auth';

export async function fetchTipos() {
  return readData(await requestLaravelWithAuth('/api/tipos'), z.array(tipoResource));
}

export async function fetchTableData(tipoId: number) {
  return readData(await requestLaravelWithAuth(`/api/sectores/cultivos/${tipoId}`), z.array(sectorResource));
}

export async function fetchTableCultivo(query?: string, currentPage?: number) {
  const params = new URLSearchParams();
  if (query) params.set('search', query.slice(0, 255));
  if (currentPage) params.set('page', String(currentPage));
  return readBody(await requestLaravelWithAuth(`/api/cultivos${params.size ? `?${params}` : ''}`), pageResource(cultivoResource));
}

export async function fetchCultivo(id: number) {
  if (!validId(id)) return null;
  const response = await requestLaravelWithAuth(`/api/cultivos/${id}`);
  if (response.status === 404) return null;
  return readData(response, cultivoResource);
}

async function deleteResource(path: string, id: number): Promise<DeleteResult> {
  if (!validId(id)) return { ok: false, message: 'Identificador inválido.' };
  return confirmDelete(() => requestLaravelWithAuth(`/api/${path}/${id}`, { method: 'DELETE' }));
}

export async function deleteCultivo(id: number): Promise<DeleteResult> {
  return deleteResource('cultivos', id);
}

export async function deleteProducto(id: number): Promise<DeleteResult> {
  return deleteResource('productos', id);
}

export async function deleteParcela(id: number): Promise<DeleteResult> {
  return deleteResource('parcelas', id);
}

export async function deleteSector(id: number): Promise<DeleteResult> {
  return deleteResource('sectores', id);
}

export async function deleteUsuario(id: number): Promise<DeleteResult> {
  try {
    const session = await auth();
    const permission = userDeletePermission(session?.user?.role, session?.user?.id, id);
    if (!permission.ok) return permission;
    return deleteResource('usuarios', id);
  } catch {
    return { ok: false, message: 'No se pudo confirmar la baja. Comprueba la conexión e inténtalo de nuevo.' };
  }
}

export async function plantarCultivo(cultivoId: number, sectorId: number) {
  const response = await requestLaravelWithAuth(`/api/cultivos/plantar/${cultivoId}`, {
    method: 'POST', body: JSON.stringify({ sector_id: sectorId }),
  });
  if (!response.ok) throw await responseError(response);
  return readBody(response, z.object({ message: z.string() }));
}

export async function fetchCultivosTipos(tipoId: number) {
  return readData(await requestLaravelWithAuth(`/api/tipos/${tipoId}/cultivos`), z.array(cultivoResource));
}

export async function fetchSectoresVacios() {
  return readData(await requestLaravelWithAuth('/api/sectores/vacios'), z.array(sectorResource));
}

export async function fetchParcela(id: number) {
  if (!validId(id)) return null;
  const response = await requestLaravelWithAuth(`/api/parcelas/${id}`);
  if (response.status === 404) return null;
  return readData(response, parcelaResource);
}

export async function fetchParcelas() {
  return readData(await requestLaravelWithAuth('/api/parcelas'), z.array(parcelaResource));
}

export async function fetchTableUsers(query?: string, currentPage?: number) {
  const params = new URLSearchParams();
  if (query) params.set('search', query.slice(0, 255));
  if (currentPage) params.set('page', String(currentPage));
  return readBody(await requestLaravelWithAuth(`/api/usuarios${params.size ? `?${params}` : ''}`), pageResource(userResource));
}

export async function fetchUsuario(id: number) {
  if (!validId(id)) return null;
  const response = await requestLaravelWithAuth(`/api/usuarios/${id}`);
  if (response.status === 404) return null;
  return readData(response, userResource);
}
