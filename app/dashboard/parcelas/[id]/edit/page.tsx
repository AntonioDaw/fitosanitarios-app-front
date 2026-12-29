import Link from 'next/link';
import { ArrowLeft, Pencil } from 'lucide-react';
import { auth } from '@/auth';
import { notFound, redirect } from 'next/navigation';
import { FormWrapper } from '@/app/components/parcelas/FormWrapper';
import { fetchParcela } from '@/app/lib/api';
import { updateParcela, type UpdateParcelaResponse } from '@/app/lib/parcelas/editarParcela';
import { parseRouteId } from '@/app/lib/crud-responses';

export default async function EditarParcela({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  const id = parseRouteId((await params).id);
  if (id === null) notFound();
  const parcelaId: number = id;
  const parcela = await fetchParcela(parcelaId);
  if (!parcela) notFound();

  async function action(formData: FormData): Promise<UpdateParcelaResponse> {
    'use server';
    return updateParcela(formData, parcelaId);
  }

  return <main className="visual-system mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href={`/dashboard/parcelas/${id}/mostrar`} className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver al detalle</Link>
    <section className="visual-card space-y-6 p-4 sm:p-6">
      <header className="flex items-center gap-3 border-b border-outline-soft pb-4">
        <span className="visual-icon"><Pencil aria-hidden="true" size={20} /></span>
        <div className="min-w-0"><p className="text-sm text-ink-muted">Parcelas</p><h1 className="visual-heading break-words text-xl sm:text-2xl">Editar parcela · {parcela.nombre}</h1></div>
      </header>
      <FormWrapper action={action} initialValues={{ ...parcela, area: parcela.area ?? undefined }} />
    </section>
  </main>;
}
