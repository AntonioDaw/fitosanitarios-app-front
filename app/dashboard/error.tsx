'use client';

export default function DashboardError({ reset }: { reset: () => void }) {
  return <section className="p-6" role="alert">
    <p>No se pudieron cargar los datos. Comprueba la conexión e inténtalo de nuevo.</p>
    <button type="button" onClick={reset}>Reintentar</button>
  </section>;
}
