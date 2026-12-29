import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { listarSectores } from '@/app/lib/catalogo/listas';
import { parseTerritoryQuery, territoryHref, type ListSearchParams } from '@/app/lib/catalogo/list-query';
import ListaSectores from '@/app/components/parcelas/ListaSectores';

export default async function SectoresPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  if (process.env.E2E_PARCELAS_FAULTS === '1') {
    const fault = (await cookies()).get('e2e_sectores_fault')?.value;
    if (fault === 'query') throw new Error('Fallo de consulta E2E de sectores');
    if (fault === 'loading') await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const { page, estado } = parseTerritoryQuery(await searchParams);
  const resultado = await listarSectores(page, estado);
  if (page > resultado.pagination.last_page) redirect(territoryHref('/dashboard/sectores', '', resultado.pagination.last_page, estado));
  return <ListaSectores sectores={resultado.data} page={page} pages={resultado.pagination.last_page} estado={estado} />;
}
