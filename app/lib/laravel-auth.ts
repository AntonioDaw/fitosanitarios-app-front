import 'server-only';

import { authOptions } from '@/auth';
import { getToken } from 'next-auth/jwt';
import { cookies } from 'next/headers';
import { requestLaravel } from './laravel';

/** Obtiene el JWT de Laravel de la cookie cifrada de Auth.js, fuera de la sesión pública. */
export async function requestLaravelWithAuth(path: string, init?: RequestInit): Promise<Response> {
  const cookieStore = await cookies();
  const secureName = '__Secure-authjs.session-token';
  const secureCookie = cookieStore.getAll().some(({ name }) =>
    name === secureName || name.startsWith(`${secureName}.`)
  );
  const jwt = await getToken({
    req: { headers: { cookie: cookieStore.toString() } },
    secureCookie,
    secret: authOptions.secret,
  });

  if (!jwt?.token || (jwt.laravelExpiresAt !== undefined && jwt.laravelExpiresAt <= Date.now() / 1000)) {
    throw new Error('No hay una sesión válida para consultar Laravel.');
  }

  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${jwt.token}`);
  return requestLaravel(path, { ...init, headers });
}

/** Conserva los mensajes de validación y evita devolver detalles de errores internos. */
export async function laravelErrorMessage(response: Response): Promise<string> {
  if (response.status === 401) return 'La sesión ya no es válida.';
  if (response.status === 403) return 'No tienes permiso para realizar esta operación.';
  if (response.status === 404) return 'No se encontró el recurso solicitado.';
  if (response.status === 422) {
    const body = await response.json().catch(() => null);
    return typeof body?.message === 'string' ? body.message : 'Los datos enviados no son válidos.';
  }
  return `La API de Laravel devolvió un error HTTP ${response.status}.`;
}

export async function fetchWithAuth(path: string, init?: RequestInit): Promise<Response> {
  const response = await requestLaravelWithAuth(path, init);
  if (!response.ok) {
    throw new Error(await laravelErrorMessage(response));
  }
  return response;
}
