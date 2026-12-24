import { z } from 'zod';
export const claveRecepcion = z.string().uuid();

const borrador = z.object({
  clave: claveRecepcion,
  valores: z.record(z.string(), z.string()),
});
export type RecepcionPendiente = z.infer<typeof borrador>;

export function recuperarRecepcion(serializado: string): RecepcionPendiente {
  return borrador.parse(JSON.parse(serializado));
}

/** Un 5xx o un fallo de transporte no permite saber si Laravel confirmó la escritura. */
export function conservarRecepcion(resultado: {
  ok: boolean;
  incierto?: boolean;
  estado?: number;
  codigo?: string;
}, estabaPendiente = false): boolean {
  return !resultado.ok && (
    Boolean(resultado.incierto) || resultado.estado === undefined ||
    resultado.codigo === 'CLAVE_IDEMPOTENCIA_REUTILIZADA' ||
    (estabaPendiente && (resultado.estado === 401 || resultado.estado === 403 || resultado.estado === 404))
  );
}
