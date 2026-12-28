import type { Sector } from '@/app/types';

export default function SectoresTable({ sectores }: { sectores: Sector[] }) {
  if (sectores.length === 0) return <p className="rounded-lg bg-surface-muted px-3 py-4 text-sm text-ink-muted">No hay sectores para este tipo de cultivo.</p>;

  return <table className="w-full table-fixed border-collapse text-left text-sm">
    <caption className="sr-only">Parcelas y sectores del tipo de cultivo</caption>
    <thead className="border-y border-outline-soft bg-surface-muted text-xs text-ink-muted">
      <tr>
        <th scope="col" className="w-[24%] px-2 py-2 font-bold [overflow-wrap:anywhere] sm:px-3">Nº parcela</th>
        <th scope="col" className="w-[52%] px-2 py-2 font-bold [overflow-wrap:anywhere] sm:px-3">Nombre parcela</th>
        <th scope="col" className="w-[24%] px-2 py-2 font-bold [overflow-wrap:anywhere] sm:px-3">Nº sector</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-outline-soft">
      {sectores.map((sector) => <tr key={sector.id}>
        <td className="px-2 py-3 align-top tabular-nums [overflow-wrap:anywhere] sm:px-3">{sector.numero_parcela ?? 'No disponible'}</td>
        <td className="px-2 py-3 align-top [overflow-wrap:anywhere] sm:px-3">{sector.parcela_nombre ?? 'No disponible'}</td>
        <td className="px-2 py-3 align-top tabular-nums [overflow-wrap:anywhere] sm:px-3">{sector.numero_sector ?? 'No disponible'}</td>
      </tr>)}
    </tbody>
  </table>;
}
