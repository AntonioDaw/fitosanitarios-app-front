import Link from 'next/link';
import { ArrowLeft, Leaf } from 'lucide-react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import FormWrapper from '@/app/components/cultivos/FormWrapper';
import { createCultivo } from '@/app/lib/cultivos/crearCultivo';
import { fetchTipos } from '@/app/lib/api';

export default async function CrearCultivo() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  const tipos = await fetchTipos();

  return <main className="visual-system mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/cultivos" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a cultivos</Link>
    <section className="visual-card space-y-6 p-4 sm:p-6">
      <header className="flex items-center gap-3 border-b border-outline-soft pb-4"><span className="visual-icon"><Leaf aria-hidden="true" size={20} /></span><div><p className="text-sm text-ink-muted">Cultivos</p><h1 className="visual-heading text-xl sm:text-2xl">Nuevo cultivo</h1></div></header>
      <FormWrapper action={createCultivo} tipos={tipos} />
    </section>
  </main>;
}
