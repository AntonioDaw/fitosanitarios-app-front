'use client';

import { useRouter } from 'next/navigation';


import UserShow from './UserShow';
import { User } from '@/app/types';




interface UserShowWrapperProps {
  user: User;
}

export default function UsuarioShowWrapper({ user }: UserShowWrapperProps) {
  const router = useRouter();

  const onDeleted = () => {
    router.push('/dashboard/usuarios');
  };

  return <UserShow user={user} onDeleted={onDeleted} />;
}
