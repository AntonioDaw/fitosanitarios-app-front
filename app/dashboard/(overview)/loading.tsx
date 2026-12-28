export default function DashboardLoading() {
  return <main className="visual-system max-w-[1400px] animate-pulse space-y-6" role="status" aria-label="Cargando el dashboard">
    <span className="sr-only">Cargando el dashboard</span>
    <section className="space-y-4" aria-hidden="true">
      <div className="h-7 w-72 max-w-full rounded-lg bg-outline-soft" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <div key={index} className="visual-card h-32 p-4">
          <div className="h-4 w-3/4 rounded bg-surface-muted" />
          <div className="mt-12 h-8 w-1/3 rounded bg-surface-muted" />
        </div>)}
      </div>
      <div className="visual-card h-16" />
    </section>
    <section className="space-y-4" aria-hidden="true">
      <div className="h-7 w-52 rounded-lg bg-outline-soft" />
      <div className="grid gap-4 xl:grid-cols-[minmax(18rem,2fr)_minmax(0,3fr)]">
        <div className="visual-card h-80" /><div className="visual-card h-80" />
      </div>
    </section>
  </main>;
}
