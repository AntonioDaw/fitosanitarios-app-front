import { z } from 'zod';

const usuarioBase = z.object({
  name: z.string().trim().min(1, 'El nombre de usuario es obligatorio.')
    .max(255, 'El nombre es demasiado largo (máximo 255 caracteres).')
    .regex(/^[0-9a-zA-ZÀ-ÿ\s.,'()-]+$/, 'El nombre solo puede contener letras, números, espacios y caracteres básicos.'),
  email: z.string().trim().min(1, 'El email es obligatorio.')
    .max(50, 'El email es demasiado largo (máximo 50 caracteres).')
    .email('El email debe tener un formato válido.'),
  role: z.enum(['admin', 'user'], { errorMap: () => ({ message: 'El rol debe ser admin o user.' }) }),
});

const password = z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(100, 'La contraseña es demasiado larga (máximo 100 caracteres).');

export const usuarioCreateSchema = usuarioBase.extend({ password });
export const usuarioUpdateSchema = usuarioBase.extend({ password: password.optional() });

/** Laravel localiza el rol de lectura; las escrituras siempre requieren el valor técnico. */
export function rolParaFormulario(role: string): 'admin' | 'user' | '' {
  if (role === 'admin' || role === 'Administrador') return 'admin';
  if (role === 'user' || role === 'Trabajador') return 'user';
  return '';
}
