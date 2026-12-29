export default function LoadingProductos() {
  return <main className="visual-system mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8" aria-busy="true">
    <h1 className="visual-heading text-2xl">Productos</h1>
    <p role="status" className="visual-card p-6 text-ink-muted">Cargando productos…</p>
  </main>;
}
