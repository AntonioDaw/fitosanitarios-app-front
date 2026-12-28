'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Leaf } from 'lucide-react';
import { laravelIconSrc } from '@/app/lib/laravel-icons';

export default function CultivoEmblem({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const path = laravelIconSrc(src);

  return <span className="visual-icon" aria-label={`Icono de ${name}`}>
    {path && !failed ? <Image src={path} width={24} height={24} alt="" onError={() => setFailed(true)} />
      : <Leaf size={22} aria-hidden="true" />}
  </span>;
}
