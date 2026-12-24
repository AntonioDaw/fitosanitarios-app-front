import { z } from 'zod';

export const parcelaSchema = z.object({

  nombre: z.string()
    .nonempty('El nombre de la parcela es obligatorio.')
    .max(255, 'El nombre es demasiado largo (máximo 255 caracteres).')
    .regex(/^[0-9a-zA-ZÀ-ÿ\s.,'()-]+$/, 'El nombre solo puede contener letras, números, espacios y caracteres básicos (.,\'()-).'),


  numero_parcela: z.string()
    .nonempty('El número de parcela es obligatorio.')
    .regex(/^[1-9]\d{0,2}$/, 'El número de parcela debe ser un entero entre 1 y 999.'),


  n_sectores: z.number({
    error: (issue) => issue.input === undefined ? 'El número de sectores es obligatorio.' : 'El número de sectores debe ser un número entero.',
  })
    .int('El número de sectores debe ser un número entero.')
    .min(0, 'El número de sectores no puede ser negativo.')
    .max(5, 'El número de sectores no puede ser mayor a 5.'),

    area: z.number({
    error: (issue) => issue.input === undefined ? 'El área es obligatoria.' : 'El área debe ser numérica.',
  })
    .gt(0, 'El área debe ser mayor que cero.'),
});
