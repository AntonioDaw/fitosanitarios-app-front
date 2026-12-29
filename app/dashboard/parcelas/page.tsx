import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ListaParcelas from '@/app/components/parcelas/ListaParcelas';
import { listarParcelas } from '@/app/lib/catalogo/listas';
import { territoryHref, parseTerritoryQuery, type ListSearchParams } from '@/app/lib/catalogo/list-query';

export default async function ParcelasPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  if (process.env.E2E_PARCELAS_FAULTS === '1') {
    const fault = (await cookies()).get('e2e_parcelas_fault')?.value;
    if (fault === 'query') throw new Error('Fallo de consulta E2E de parcelas');
    if (fault === 'loading') await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const { search, page, estado } = parseTerritoryQuery(await searchParams);
  const result = await listarParcelas(search, page, estado);
  if (page > result.pagination.last_page) redirect(territoryHref('/dashboard/parcelas', search, result.pagination.last_page, estado));

  return <div className="w-full">
    <ListaParcelas data={result.data} page={page} totalPages={result.pagination.last_page} search={search} estado={estado} />
  </div>;
}
