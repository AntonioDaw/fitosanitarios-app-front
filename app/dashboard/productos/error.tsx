'use client';

export default function ErrorProductos({ retry }: { retry: () => void }) {
  return <main className="visual-system mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
    <section className="visual-card space-y-3 p-6">
      <h1 className="visual-heading text-xl">No se pudieron cargar los productos</h1>
      <p role="alert" className="text-ink-muted">Comprueba la conexión e inténtalo de nuevo.</p>
      <button type="button" onClick={retry} className="visual-focus min-h-11 rounded-lg bg-brand-900 px-4 font-bold text-white">Reintentar</button>
    </section>
  </main>;
}
