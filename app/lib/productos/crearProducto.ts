'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { formFailure } from '../crud-responses';
import { requestLaravelWithAuth } from '../laravel-auth';
import { productoSchema } from './productoSchema';

export type ProductoFormValues = {
  nombre?: string; sustancia_activa?: string; presentacion?: string; uso?: string; precio?: string | number;
};
export type CreateProductoResponse = {
  success: boolean; errors: Record<string, string[]>; message?: string; values?: ProductoFormValues;
};

export async function createProducto(formData: FormData): Promise<CreateProductoResponse> {
  const values = {
    nombre: String(formData.get('nombre') ?? ''), sustancia_activa: String(formData.get('sustancia_activa') ?? ''),
    presentacion: String(formData.get('presentacion') ?? ''), uso: String(formData.get('uso') ?? ''),
    precio: String(formData.get('precio') ?? ''),
  };
  const parsed = productoSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors, values, message: 'Revisa los campos indicados.' };
  const session = await auth();
  if (session?.user.role !== 'admin') return { success: false, errors: {}, values, message: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth('/api/productos', { method: 'POST', body: JSON.stringify(parsed.data) });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { success: false, errors: failure.errors, values, message: failure.message };
    }
  } catch {
    return { success: false, errors: {}, values, message: 'No se pudo confirmar el alta. Comprueba la conexión e inténtalo de nuevo.' };
  }
  revalidatePath('/dashboard/productos');
  redirect('/dashboard/productos');
}
