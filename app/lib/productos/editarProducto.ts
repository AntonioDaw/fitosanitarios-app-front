'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { formFailure, validId } from '../crud-responses';
import { requestLaravelWithAuth } from '../laravel-auth';
import { productoSchema } from './productoSchema';
import type { CreateProductoResponse } from './crearProducto';

export type UpdateProductoResponse = CreateProductoResponse;

export async function updateProducto(formData: FormData, id: number): Promise<UpdateProductoResponse> {
  const values = {
    nombre: String(formData.get('nombre') ?? ''), sustancia_activa: String(formData.get('sustancia_activa') ?? ''),
    presentacion: String(formData.get('presentacion') ?? ''), uso: String(formData.get('uso') ?? ''),
    precio: String(formData.get('precio') ?? ''),
  };
  if (!validId(id)) return { success: false, errors: {}, values, message: 'Identificador de producto inválido.' };
  const parsed = productoSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors, values, message: 'Revisa los campos indicados.' };
  const session = await auth();
  if (session?.user.role !== 'admin') return { success: false, errors: {}, values, message: 'Esta operación requiere permisos de administrador.' };
  try {
    const response = await requestLaravelWithAuth(`/api/productos/${id}`, { method: 'PUT', body: JSON.stringify(parsed.data) });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { success: false, errors: failure.errors, values, message: failure.message };
    }
  } catch {
    return { success: false, errors: {}, values, message: 'No se pudo confirmar la edición. Comprueba la conexión e inténtalo de nuevo.' };
  }
  revalidatePath('/dashboard/productos');
  redirect('/dashboard/productos');
}
