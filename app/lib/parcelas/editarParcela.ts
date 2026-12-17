'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { formFailure, validId } from '../crud-responses';
import { requestLaravelWithAuth } from '../laravel-auth';
import { parcelaUpdateSchema } from './parcelaUpdateSchema';
import type { CreateParcelaResponse } from './crearParcela';

export type UpdateParcelaResponse = CreateParcelaResponse;

export async function updateParcela(formData: FormData, id: number): Promise<UpdateParcelaResponse> {
  const values = {
    nombre: String(formData.get('nombre') ?? ''), numero_parcela: String(formData.get('numero_parcela') ?? ''),
    area: String(formData.get('area') ?? ''),
  };
  if (!validId(id)) return { success: false, errors: {}, values, message: 'Identificador de parcela inválido.' };
  const parsed = parcelaUpdateSchema.safeParse({ ...values, area: Number(values.area) });
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors, values, message: 'Revisa los campos indicados.' };

  const session = await auth();
  if (session?.user.role !== 'admin') return { success: false, errors: {}, values, message: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth(`/api/parcelas/${id}`, {
      method: 'PUT', body: JSON.stringify(parsed.data),
    });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { success: false, errors: failure.errors, values, message: failure.message };
    }
  } catch {
    return { success: false, errors: {}, values, message: 'No se pudo confirmar la edición. Comprueba la conexión e inténtalo de nuevo.' };
  }
  revalidatePath(`/dashboard/parcelas/${id}/mostrar`);
  revalidatePath('/dashboard/parcelas');
  redirect(`/dashboard/parcelas/${id}/mostrar`);
}
