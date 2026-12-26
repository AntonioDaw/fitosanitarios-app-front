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
    router.refresh();
  };

  return <ParcelaShow parcela={parcela} onDelete={onDelete} />;
}
