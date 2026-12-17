import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import ListaParcelas from '@/app/components/parcelas/ListaParcelas';
import { listarParcelas } from '@/app/lib/catalogo/listas';
import { listHref, parseListQuery, type ListSearchParams } from '@/app/lib/catalogo/list-query';

export default async function ParcelasPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  const { search, page } = parseListQuery(await searchParams);
  const result = await listarParcelas(search, page);
  if (page > result.pagination.last_page) redirect(listHref('/dashboard/parcelas', search, result.pagination.last_page));

  return <div className="flex items-center justify-center min-h-screen bg-white-50"><div className="w-full">
    <ListaParcelas data={result.data} page={page} totalPages={result.pagination.last_page} search={search} />
  </div></div>;
}
