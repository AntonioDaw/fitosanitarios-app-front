import 'server-only';

export function laravelOrigin(): string {
  const configuredUrl = process.env.LARAVEL_API_URL;
  if (!configuredUrl) {
    throw new Error('Falta configurar LARAVEL_API_URL.');
  }

  const base = new URL(configuredUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) {
    throw new Error('LARAVEL_API_URL debe ser un origen HTTP o HTTPS sin credenciales.');
  }
  return base.origin;
}

/** Envía solicitudes al origen de Laravel configurado para este entorno. */
export function requestLaravel(path: string, init?: RequestInit): Promise<Response> {
  const origin = laravelOrigin();
  const url = new URL(path, origin);
  if (!path.startsWith('/api/') || url.origin !== origin || !url.pathname.startsWith('/api/')) {
    throw new Error('La solicitud no tiene un destino de API de Laravel válido.');
  }

  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  if (typeof init?.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(url, {
    ...init,
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: init?.signal ?? AbortSignal.timeout(10_000),
  });
}
