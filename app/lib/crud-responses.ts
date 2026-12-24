import { z } from 'zod';

export type DeleteResult = { ok: true } | { ok: false; message: string; status?: number };

export class LaravelResponseError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'LaravelResponseError';
    this.status = status;
  }
}

const errorBody = z.object({ message: z.string().min(1).max(500).optional() });
const validationBody = errorBody.extend({ errors: z.record(z.string(), z.array(z.string())).optional() });

/** Traduce los fallos HTTP sin mostrar detalles internos de Laravel al usuario. */
export async function responseError(response: Response): Promise<LaravelResponseError> {
  const fixed: Record<number, string> = {
    401: 'La sesión ya no es válida. Vuelve a iniciar sesión.',
    403: 'No tienes permiso para realizar esta operación.',
    404: 'El recurso ya no está disponible.',
  };
  let message: string | undefined = fixed[response.status];
  if (!message && (response.status === 409 || response.status === 422)) {
    const body = errorBody.safeParse(await response.json().catch(() => null));
    message = body.success ? body.data.message : undefined;
  }
  message ??= response.status === 409 ? 'El estado cambió. Actualiza los datos e inténtalo de nuevo.'
    : response.status === 422 ? 'Revisa los datos enviados.' : 'Laravel no pudo completar la operación.';
  return new LaravelResponseError(response.status, message);
}

/** Conserva los errores de campo de Laravel sin convertir un rechazo en éxito. */
export async function formFailure(response: Response): Promise<{ message: string; errors: Record<string, string[]> }> {
  const parsed = response.status === 422
    ? validationBody.safeParse(await response.clone().json().catch(() => null)) : null;
  return {
    message: (await responseError(response)).message,
    errors: parsed?.success ? parsed.data.errors ?? {} : {},
  };
}

/** Solo confirma una baja cuando Laravel ha confirmado la respuesta HTTP. */
export async function confirmDelete(request: () => Promise<Response>): Promise<DeleteResult> {
  try {
    const response = await request();
    if (response.ok) return { ok: true };
    const error = await responseError(response);
    return { ok: false, status: error.status, message: error.message };
  } catch {
    return { ok: false, message: 'No se pudo confirmar la baja. Comprueba la conexión e inténtalo de nuevo.' };
  }
}

export async function readData<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  if (!response.ok) throw await responseError(response);
  const body = await response.json().catch(() => null);
  const data = body && typeof body === 'object' && 'data' in body ? body.data : undefined;
  const result = schema.safeParse(data);
  if (!result.success) throw new Error('La respuesta de Laravel no tiene el formato esperado.');
  return result.data;
}

export async function readBody<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  if (!response.ok) throw await responseError(response);
  const body = await response.json().catch(() => null);
  const result = schema.safeParse(body);
  if (!result.success) throw new Error('La respuesta de Laravel no tiene el formato esperado.');
  return result.data;
}

export function validId(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0;
}

export function parseRouteId(value: string): number | null {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return validId(id) ? id : null;
}

export function userDeletePermission(role: string | undefined, accountId: string | undefined, targetId: number): DeleteResult {
  if (!validId(targetId)) return { ok: false, message: 'Identificador inválido.' };
  if (role !== 'admin') return { ok: false, status: 403, message: 'No tienes permiso para eliminar usuarios.' };
  if (!accountId || !validId(Number(accountId))) return { ok: false, status: 401, message: 'La sesión ya no es válida.' };
  if (Number(accountId) === targetId) return { ok: false, status: 403, message: 'No puedes eliminar tu propio usuario.' };
  return { ok: true };
}
