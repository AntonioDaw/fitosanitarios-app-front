'use server';

import { z } from 'zod';
import { auth } from '@/auth';
import { confirmDelete, LaravelResponseError, readBody, readData, responseError, userDeletePermission, validId, type DeleteResult } from './crud-responses';
import { cultivoResource, parcelaResource, sectorResource, tipoResource, userResource } from './legacy-contracts';
import { requestLaravelWithAuth } from './laravel-auth';

export async function fetchTipos() {
  return readData(await requestLaravelWithAuth('/api/tipos'), z.array(tipoResource));
}

export async function fetchTableData(tipoId: number) {
  return readData(await requestLaravelWithAuth(`/api/sectores/cultivos/${tipoId}`), z.array(sectorResource));
}

export async function fetchCultivo(id: number) {
  if (!validId(id)) return null;
  const response = await requestLaravelWithAuth(`/api/cultivos/${id}`);
  if (response.status === 404) return null;
  return readData(response, cultivoResource);
}

async function deleteResource(path: string, id: number): Promise<DeleteResult> {
  if (!validId(id)) return { ok: false, message: 'Identificador inválido.' };
  const session = await auth();
  if (path === 'usuarios') {
    const permission = userDeletePermission(session?.user?.role, session?.user?.id, id);
    if (!permission.ok) return permission;
  } else if (session?.user?.role !== 'admin') {
    return { ok: false, status: session ? 403 : 401, message: 'Esta operación requiere permisos de administrador.' };
  }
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
  return deleteResource('usuarios', id);
}

export async function plantarCultivo(cultivoId: number, sectorId: number) {
  const session = await auth();
  if (session?.user?.role !== 'admin') throw new LaravelResponseError(session ? 403 : 401, 'Esta operación requiere permisos de administrador.');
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

export async function fetchUsuario(id: number) {
  if (!validId(id)) return null;
  const response = await requestLaravelWithAuth(`/api/usuarios/${id}`);
  if (response.status === 404) return null;
  return readData(response, userResource);
}
