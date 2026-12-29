export default function LoadingParcelas() {
  return <main className="visual-system mx-auto w-full max-w-6xl animate-pulse space-y-6 p-4 sm:p-6 lg:p-8" aria-label="Cargando parcelas" role="status">
    <div className="h-9 w-48 rounded bg-surface-muted" />
    <div className="h-11 max-w-xl rounded bg-surface-muted" />
    <div className="visual-card space-y-3 p-4">{[1, 2, 3].map((item) => <div key={item} className="h-16 rounded bg-surface-muted" />)}</div>
    <span className="sr-only">Cargando parcelas…</span>
  </main>;
}
