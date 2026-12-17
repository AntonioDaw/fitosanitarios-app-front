import 'server-only';

import { readBody } from '../crud-responses';
import { cultivoResource, pageResource, parcelaResource, userResource } from '../legacy-contracts';
import { requestLaravelWithAuth } from '../laravel-auth';
import { listHref } from './list-query';

export async function listarUsuarios(search: string, page: number) {
  return readBody(await requestLaravelWithAuth(listHref('/api/usuarios', search, page)), pageResource(userResource));
}

export async function listarCultivos(search: string, page: number) {
  return readBody(await requestLaravelWithAuth(listHref('/api/cultivos', search, page)), pageResource(cultivoResource));
}

export async function listarParcelas(search: string, page: number) {
  return readBody(await requestLaravelWithAuth(listHref('/api/parcelas', search, page)), pageResource(parcelaResource));
}
