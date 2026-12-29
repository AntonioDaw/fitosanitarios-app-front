import Link from 'next/link';
import { ArrowLeft, Leaf } from 'lucide-react';
import { auth } from '@/auth';
import { notFound, redirect } from 'next/navigation';
import type { CreateFormState } from '@/app/components/cultivos/CreateCultivoForm';
import FormWrapper from '@/app/components/cultivos/FormWrapper';
import { fetchCultivo, fetchTipos } from '@/app/lib/api';
import { updateCultivo } from '@/app/lib/cultivos/editarCultivo';
import { parseRouteId } from '@/app/lib/crud-responses';

export default async function EditCultivoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  const id = parseRouteId((await params).id);
  if (id === null) notFound();
  const cultivo = await fetchCultivo(id);
  if (!cultivo) notFound();
  const tipos = await fetchTipos();
  async function action(formData: FormData): Promise<CreateFormState> {
    'use server';
    return updateCultivo(id!, formData);
  }

  return <main className="visual-system mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/cultivos" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a cultivos</Link>
    <section className="visual-card space-y-6 p-4 sm:p-6">
      <header className="flex items-center gap-3 border-b border-outline-soft pb-4"><span className="visual-icon"><Leaf aria-hidden="true" size={20} /></span><div><p className="text-sm text-ink-muted">Cultivos</p><h1 className="visual-heading text-xl sm:text-2xl">Editar cultivo</h1></div></header>
      <FormWrapper tipos={tipos} action={action} initialValues={cultivo} />
    </section>
  </main>;
}
