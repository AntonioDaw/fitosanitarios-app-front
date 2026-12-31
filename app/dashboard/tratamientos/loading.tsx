import { pagina, panel } from '@/app/components/tratamientos/Presentacion';

export default function CargandoTratamientos() {
  return <main className={pagina}><p role="status" className={panel}>Cargando tratamientos…</p></main>;
}
