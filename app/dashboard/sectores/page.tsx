import Link from 'next/link';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { listarSectores } from '@/app/lib/catalogo/listas';
import { parseTerritoryQuery, territoryHref, type ListSearchParams } from '@/app/lib/catalogo/list-query';
import ListaSectores from '@/app/components/parcelas/ListaSectores';

export default async function SectoresPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  const { page, estado } = parseTerritoryQuery(await searchParams);
  const resultado = await listarSectores(page, estado);
  if (page > resultado.pagination.last_page) redirect(territoryHref('/dashboard/sectores', '', resultado.pagination.last_page, estado));
  return <main className="mx-auto max-w-5xl space-y-4 p-4">
    <Link href="/dashboard/parcelas" className="underline">Volver a parcelas</Link>
    <h1 className="text-2xl font-bold">Sectores</h1>
    <ListaSectores sectores={resultado.data} page={page} pages={resultado.pagination.last_page} estado={estado} />
  </main>;
}
