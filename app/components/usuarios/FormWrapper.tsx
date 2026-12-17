'use client';

import React from 'react';




import UsuarioForm from './UsuarioForm';
import type { CreateUsuarioResponse, UsuarioFormValues } from '@/app/lib/usuarios/crearUsuario';

interface FormWrapperProps {
  initialValues?: UsuarioFormValues;
  action: (formData: FormData) => Promise<CreateUsuarioResponse>;
}


export function FormWrapper({ action, initialValues }: FormWrapperProps) {



  return (
    <UsuarioForm

      action={action}
      initialData={initialValues}
    />
  );
}
