'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { formFailure } from '../crud-responses';
import { requestLaravelWithAuth } from '../laravel-auth';
import { usuarioCreateSchema } from './UsuarioSchema';

export type UsuarioFormValues = { name?: string; email?: string; role?: string };
export type CreateUsuarioResponse = {
  success: boolean;
  errors: Record<string, string[]>;
  message?: string;
  values?: UsuarioFormValues;
};

export async function createUsuario(formData: FormData): Promise<CreateUsuarioResponse> {
  const raw = {
    name: formData.get('name'), email: formData.get('email'),
    role: formData.get('role'), password: formData.get('password'),
  };
  const values = {
    name: typeof raw.name === 'string' ? raw.name : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    role: typeof raw.role === 'string' ? raw.role : '',
  };
  const parsed = usuarioCreateSchema.safeParse(raw);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors, values, message: 'Revisa los campos indicados.' };

  const session = await auth();
  if (session?.user.role !== 'admin') {
    return { success: false, errors: {}, values, message: 'Esta operación requiere permisos de administrador.' };
  }
  try {
    const response = await requestLaravelWithAuth('/api/usuarios', {
      method: 'POST', body: JSON.stringify(parsed.data),
    });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { success: false, errors: failure.errors, values, message: failure.message };
    }
  } catch {
    return { success: false, errors: {}, values, message: 'No se pudo confirmar el alta. Comprueba la conexión e inténtalo de nuevo.' };
  }
  revalidatePath('/dashboard/usuarios');
  redirect('/dashboard/usuarios');
}
