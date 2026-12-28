'use client';

export default function ErrorNotificaciones({ reset }: { reset: () => void }) {
  return <section className="visual-system visual-card max-w-xl space-y-4 p-5" role="alert">
    <h1 className="visual-heading text-xl">No se pudieron cargar las notificaciones</h1>
    <p className="text-sm text-ink-muted">Comprueba la conexión e inténtalo de nuevo.</p>
    <button type="button" onClick={reset} className="visual-focus rounded-lg bg-brand-900 px-4 py-2 font-bold text-white hover:bg-brand-700">Reintentar</button>
  </section>;
}
