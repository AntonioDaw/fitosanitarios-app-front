import ShowWrapper from '@/app/components/usuarios/ShowWrapper';
import { fetchUsuario } from '@/app/lib/api';
import { bebas_Neue } from '@/app/ui/fonts';
import { Breadcrumbs } from 'anjrot-components';
import { notFound } from 'next/navigation';
import { parseRouteId } from '@/app/lib/crud-responses';

type PageProps = {
  params: Promise<{ id: string }>;
};



const UsuariosShow = async ({ params }: PageProps) => {
  const id = parseRouteId((await params).id);
  if (id === null) notFound();
  const breadCrumbs = [
    { label: "Usuarios", href: "/dashboard/usuarios" },
    { label: "Mostrar usuario", href: `/dashboard/usuarios/${id}/mostrar`, active: true }

  ];
  const usuario = await fetchUsuario(id);
  if (!usuario) notFound();
  return (
    <main>
      <Breadcrumbs
        breadcrumb={breadCrumbs}
        className={`${bebas_Neue.className} mb-6`}
      />
      <ShowWrapper user={usuario} />
    </main>
  );
};

export default UsuariosShow;
