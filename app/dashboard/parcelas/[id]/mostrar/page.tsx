import ParcelaShowWrapper from '@/app/components/parcelas/ShowWrapper';
import { fetchParcela } from '@/app/lib/api';
import { bebas_Neue } from '@/app/ui/fonts';
import { Breadcrumbs } from 'anjrot-components';
import { notFound } from 'next/navigation';
import { parseRouteId } from '@/app/lib/crud-responses';

type PageProps = {
  params: Promise<{ id: string }>;
};



const ParcelasShow = async ({ params }: PageProps) => {
  const id = parseRouteId((await params).id);
  if (id === null) notFound();
  const breadCrumbs = [
    { label: "Parcelas", href: "/dashboard/parcelas" },
    { label: "Mostrar parcela", href: `/dashboard/parcelas/${id}/mostrar`, active: true }

  ];
  const parcela = await fetchParcela(id);
  if (!parcela) notFound();
  return (
    <main>
      <Breadcrumbs
        breadcrumb={breadCrumbs}
        className={`${bebas_Neue.className} mb-6`}
      />
      <ParcelaShowWrapper parcela={parcela} />
    </main>
  );
};

export default ParcelasShow;
