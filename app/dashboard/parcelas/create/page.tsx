import Link from 'next/link';
import { ArrowLeft, LandPlot } from 'lucide-react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { FormWrapper } from '@/app/components/parcelas/FormWrapper';
import { createParcela, type CreateParcelaResponse } from '@/app/lib/parcelas/crearParcela';

export default async function CrearParcela() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');

  async function action(formData: FormData): Promise<CreateParcelaResponse> {
    'use server';
    return createParcela(formData);
  }

  return <main className="visual-system mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
    <Link href="/dashboard/parcelas" className="visual-focus inline-flex items-center gap-2 rounded text-sm font-bold text-brand-900 underline underline-offset-4"><ArrowLeft aria-hidden="true" size={17} />Volver a parcelas</Link>
    <section className="visual-card space-y-6 p-4 sm:p-6">
      <header className="flex items-center gap-3 border-b border-outline-soft pb-4">
        <span className="visual-icon"><LandPlot aria-hidden="true" size={20} /></span>
        <div><p className="text-sm text-ink-muted">Parcelas</p><h1 className="visual-heading text-xl sm:text-2xl">Nueva parcela</h1></div>
      </header>
      <FormWrapper action={action} />
    </section>
  </main>;
}
