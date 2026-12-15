'use client';

export default function ErrorInventario({ reset }: { reset: () => void }) {
  return <section className="p-6 space-y-3">
    <h1 className="text-xl font-semibold">No se pudo cargar la consulta</h1>
    <p role="alert">Comprueba la conexión e inténtalo de nuevo.</p>
    <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={reset}>Reintentar</button>
  </section>;
}
