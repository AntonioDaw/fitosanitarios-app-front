'use client';

import { pagina, panel, primario, titulo } from '@/app/components/tratamientos/Presentacion';

export default function ErrorTratamientos({ retry }: { retry: () => void }) {
  return <main className={pagina}><section className={panel}>
    <h1 className={titulo}>No se pudieron cargar los tratamientos</h1>
    <p role="alert" className="text-ink-muted">Comprueba la conexión e inténtalo de nuevo.</p>
    <button type="button" onClick={retry} className={primario}>Reintentar</button>
  </section></main>;
}
