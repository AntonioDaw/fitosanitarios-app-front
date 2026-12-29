'use client';

export default function ErrorParcelas({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="visual-system mx-auto w-full max-w-3xl p-4 sm:p-6 lg:p-8">
    <section role="alert" className="visual-card space-y-4 p-6">
      <h1 className="visual-heading text-xl">No se pudieron cargar las parcelas</h1>
      <p>Comprueba la conexión e inténtalo de nuevo.</p>
      <button type="button" onClick={reset} className="visual-focus min-h-11 rounded-lg bg-brand-900 px-5 font-bold text-white">Reintentar</button>
    </section>
  </main>;
}
