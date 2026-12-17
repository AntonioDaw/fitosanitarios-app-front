'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { formFailure } from '../crud-responses';
import { requestLaravelWithAuth } from '../laravel-auth';
import { parcelaSchema } from './parcelaSchema';

export type ParcelaFormValues = {
  nombre?: string; numero_parcela?: string | number; area?: string | number; n_sectores?: string | number;
};
export type CreateParcelaResponse = {
  success: boolean; errors: Record<string, string[]>; message?: string; values?: ParcelaFormValues;
};

export async function createParcela(formData: FormData): Promise<CreateParcelaResponse> {
  const values = {
    nombre: String(formData.get('nombre') ?? ''), numero_parcela: String(formData.get('numero_parcela') ?? ''),
    area: String(formData.get('area') ?? ''), n_sectores: String(formData.get('n_sectores') ?? ''),
  };
  const parsed = parcelaSchema.safeParse({
    ...values, area: Number(values.area), n_sectores: Number(values.n_sectores),
  });
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors, values, message: 'Revisa los campos indicados.' };

  const session = await auth();
  if (session?.user.role !== 'admin') return { success: false, errors: {}, values, message: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth('/api/parcelas', {
      method: 'POST', body: JSON.stringify(parsed.data),
    });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { success: false, errors: failure.errors, values, message: failure.message };
    }
  } catch {
    return { success: false, errors: {}, values, message: 'No se pudo confirmar el alta. Comprueba la conexión e inténtalo de nuevo.' };
  }
  revalidatePath('/dashboard/parcelas');
  redirect('/dashboard/parcelas');
}
