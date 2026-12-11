import { laravelOrigin } from '@/app/lib/laravel';
import { laravelIconName } from '@/app/lib/laravel-icons';

/** Sirve únicamente los PNG públicos de Laravel, sin aceptar un host ni reenviar credenciales. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!laravelIconName.test(name)) return new Response(null, { status: 404 });

  try {
    const response = await fetch(new URL(`/icons/${name}`, laravelOrigin()), {
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) return new Response(null, { status: 404 });
    if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/png') {
      return new Response(null, { status: 502 });
    }

    return new Response(response.body, {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
