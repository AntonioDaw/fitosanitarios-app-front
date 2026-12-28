export default function CargandoNotificaciones() {
  return <main className="visual-system mx-auto max-w-[1120px] animate-pulse space-y-6" role="status" aria-label="Cargando notificaciones">
    <span className="sr-only">Cargando notificaciones</span>
    <div className="h-20 max-w-sm rounded-lg bg-outline-soft" aria-hidden="true" />
    <div className="grid gap-4 lg:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => <div key={index} className="visual-card h-48 p-5">
        <div className="h-10 w-1/2 rounded bg-surface-muted" />
        <div className="mt-6 h-5 w-3/4 rounded bg-surface-muted" />
        <div className="mt-6 h-8 w-1/3 rounded bg-surface-muted" />
      </div>)}
    </div>
  </main>;
}
