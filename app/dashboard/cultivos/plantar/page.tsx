import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import PlantarSectores from '@/app/components/parcelas/PlantarSectores';

export default async function PlantarPage() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'admin') redirect('/nopermitido');
  return <PlantarSectores />;
}
