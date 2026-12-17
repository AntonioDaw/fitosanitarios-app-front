'use client';

import { useRouter } from 'next/navigation';

import { Parcela} from '@/app/types';
import ParcelaShow from './ParcelaShow';



interface ParcelaShowWrapperProps {
  parcela: Parcela;
}

export default function ParcelaShowWrapper({ parcela }: ParcelaShowWrapperProps) {
  const router = useRouter();

  const onDelete = () => {
    router.push('/dashboard/parcelas');
  };

  return <ParcelaShow parcela={parcela} onDelete={onDelete} />;
}
