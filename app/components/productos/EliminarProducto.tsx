'use client';

import { useRouter } from 'next/navigation';
import DeleteButton from '../DeleteButton';

export default function EliminarProducto({ id }: { id: number }) {
  const router = useRouter();
  return <DeleteButton id={id} tipo="Producto" onDeleted={() => router.refresh()} className="rounded border border-red-700 px-2 py-1 text-red-800" />;
}
