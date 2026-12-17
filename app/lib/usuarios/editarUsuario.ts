'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { formFailure, validId } from '../crud-responses';
import { requestLaravelWithAuth } from '../laravel-auth';
import { usuarioUpdateSchema } from './UsuarioSchema';
import type { CreateUsuarioResponse } from './crearUsuario';

export type UpdateUsuarioResponse = CreateUsuarioResponse;

export async function updateUsuario(formData: FormData, id: number): Promise<UpdateUsuarioResponse> {
  const raw = { name: formData.get('name'), email: formData.get('email'), role: formData.get('role') };
  const values = {
    name: typeof raw.name === 'string' ? raw.name : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    role: typeof raw.role === 'string' ? raw.role : '',
  };
  if (!validId(id)) return { success: false, errors: {}, values, message: 'Identificador de usuario inválido.' };
  const parsed = usuarioUpdateSchema.safeParse(raw);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors, values, message: 'Revisa los campos indicados.' };

  const session = await auth();
  if (session?.user.role !== 'admin') {
    return { success: false, errors: {}, values, message: 'Esta operación requiere permisos de administrador.' };
  }
  try {
    const response = await requestLaravelWithAuth(`/api/usuarios/${id}`, {
      method: 'PUT', body: JSON.stringify(parsed.data),
    });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { success: false, errors: failure.errors, values, message: failure.message };
    }
  } catch {
    return { success: false, errors: {}, values, message: 'No se pudo confirmar la edición. Comprueba la conexión e inténtalo de nuevo.' };
  }
  revalidatePath(`/dashboard/usuarios/${id}/mostrar`);
  revalidatePath('/dashboard/usuarios');
  redirect(`/dashboard/usuarios/${id}/mostrar`);
}
