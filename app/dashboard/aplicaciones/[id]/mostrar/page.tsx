import ShowWrapper from '@/app/components/aplicaciones/ShowWrapper';
import { fetchAplicacion } from '@/app/lib/api';
import { bebas_Neue } from '@/app/ui/fonts';
import { Breadcrumbs } from 'anjrot-components';
import { redirect } from 'next/navigation';

const AplicacionShow = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const id = Number((await params).id);

  const breadCrumbs = [
    { label: "Aplicacion", href: "/dashboard/aplicaciones/legado" },
    { label: "Mostrar aplicacion", href: `/dashboard/aplicaciones/${id}/mostrar`, active: true }
  ];

  const aplicacion = await fetchAplicacion(id);

  if (!aplicacion.id) {
    redirect('/dashboard/aplicaciones/legado');
  }

  return (
    <main>
      <Breadcrumbs
        breadcrumb={breadCrumbs}
        className={`${bebas_Neue.className} mb-6`}
      />
      <ShowWrapper aplicacion={aplicacion} />
    </main>
  );
};

export default AplicacionShow;
