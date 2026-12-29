'use server';

import { z } from 'zod';
import { auth } from '@/auth';
import { fetchTipos } from '@/app/lib/api';
import { requestLaravelWithAuth } from '../laravel-auth';
import { formFailure } from '../crud-responses';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { CreateFormState } from '../../components/cultivos/CreateCultivoForm';

const soloLetrasRegex = /^[A-Za-zÁÉÍÓÚÜáéíóúüÑñ\s]+$/;

export const createCultivo = async (
  formData: FormData
): Promise<CreateFormState> => {
  const values = { nombre: String(formData.get('nombre') ?? ''), tipo_id: String(formData.get('tipo') ?? '') };
  if ((await auth())?.user.role !== 'admin') {
    return { errors: {}, message: 'Esta operación requiere permisos de administrador.', values };
  }
  let idsValidos: number[];
  try {
    idsValidos = (await fetchTipos()).map((tipo) => tipo.id);
  } catch {
    return { errors: {}, message: 'No se pudieron consultar los tipos de cultivo.', values };
  }

  const schema = z.object({
    nombre: z
      .string()
      .min(1, 'El nombre es obligatorio')
      .regex(soloLetrasRegex, 'El nombre solo puede contener letras y espacios'),
    tipo: z.coerce
      .number()
      .int()
      .refine((id) => idsValidos.includes(id), {
        message: 'El tipo seleccionado no es válido',
      }),
  });

  const validatedFields = schema.safeParse({
    nombre: formData.get('nombre'),
    tipo: formData.get('tipo'),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Campos inválidos',
      values,
    };
  }

  const cultivoData = {
    nombre: validatedFields.data.nombre,
    tipo_id: validatedFields.data.tipo,
  };

  try {
    const response = await requestLaravelWithAuth(`/api/cultivos`, {
      method: 'POST',
      body: JSON.stringify(cultivoData),
    });
    if (!response.ok) {
      const failure = await formFailure(response);
      return { errors: { nombre: failure.errors.nombre, tipo: failure.errors.tipo_id }, message: failure.message, values };
    }
  } catch {
    return {
      errors: {},
      message: 'No se pudo confirmar el alta de cultivo. Comprueba la conexión.',
      values,
    };
  }

  revalidatePath('/dashboard/cultivos');
  redirect('/dashboard/cultivos');
};

