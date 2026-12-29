import { auth } from '@/auth';
import { notFound, redirect } from 'next/navigation';
import ParcelaShowWrapper from '@/app/components/parcelas/ShowWrapper';
import { fetchParcela } from '@/app/lib/api';
import { parseRouteId } from '@/app/lib/crud-responses';

export default async function MostrarParcela({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  const id = parseRouteId((await params).id);
  if (id === null) notFound();
  const parcela = await fetchParcela(id);
  if (!parcela) notFound();
  return <ParcelaShowWrapper parcela={parcela} />;
}
