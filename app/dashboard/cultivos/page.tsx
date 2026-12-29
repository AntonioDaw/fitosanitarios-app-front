import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ListaCultivos from '@/app/components/cultivos/ListaCultivos';
import { listarCultivos } from '@/app/lib/catalogo/listas';
import { listHref, parseListQuery, type ListSearchParams } from '@/app/lib/catalogo/list-query';

export default async function CultivosPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  if (process.env.E2E_PARCELAS_FAULTS === '1') {
    const fault = (await cookies()).get('e2e_cultivos_fault')?.value;
    if (fault === 'query') throw new Error('Fallo de consulta E2E de cultivos');
    if (fault === 'loading') await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const { search, page } = parseListQuery(await searchParams);
  const result = await listarCultivos(search, page);
  if (page > result.pagination.last_page) redirect(listHref('/dashboard/cultivos', search, result.pagination.last_page));

  return <div className="w-full">
    <ListaCultivos data={result.data} page={page} totalPages={result.pagination.last_page} search={search} />
  </div>;
}
