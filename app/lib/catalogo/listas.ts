import 'server-only';

import { readBody } from '../crud-responses';
import { cultivoResource, pageResource, parcelaResource, userResource } from '../legacy-contracts';
import { requestLaravelWithAuth } from '../laravel-auth';
import { listHref } from './list-query';
import { territoryHref } from './list-query';
import type { EstadoTerritorio } from '../territorio/contratos';
import { sectorResource } from '../legacy-contracts';

export async function listarUsuarios(search: string, page: number) {
  return readBody(await requestLaravelWithAuth(listHref('/api/usuarios', search, page)), pageResource(userResource));
}

export async function listarCultivos(search: string, page: number) {
  return readBody(await requestLaravelWithAuth(listHref('/api/cultivos', search, page)), pageResource(cultivoResource));
}

export async function listarParcelas(search: string, page: number, estado: EstadoTerritorio = 'activos') {
  return readBody(await requestLaravelWithAuth(territoryHref('/api/parcelas', search, page, estado)), pageResource(parcelaResource));
}

export async function listarSectores(page: number, estado: EstadoTerritorio = 'activos') {
  return readBody(await requestLaravelWithAuth(territoryHref('/api/sectores', '', page, estado)), pageResource(sectorResource));
}
