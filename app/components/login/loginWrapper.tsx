'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import LoginForm from './loginForm';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (procesando) return;
    setError(null);
    setProcesando(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const res = await signIn('credentials', { redirect: false, email, password, redirectTo: '/dashboard' });
      if (res?.ok && !res.error) {
        router.replace('/dashboard');
        router.refresh();
      } else {
        setError(res?.error === 'CredentialsSignin' ? 'Credenciales inválidas' : 'No se pudo contactar con el servicio de autenticación. Inténtalo más tarde.');
      }
    } catch {
      setError('No se pudo contactar con el servicio de autenticación. Inténtalo más tarde.');
    } finally {
      setProcesando(false);
    }
  }

return <LoginForm onSubmit={handleSubmit} error={error} procesando={procesando} />;
}
