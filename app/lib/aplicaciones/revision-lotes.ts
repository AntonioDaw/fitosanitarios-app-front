import { z } from 'zod';
import { paginaV2, saldoV2 } from '../v2-response-contracts.ts';
import type { LoteRevision } from './v2-tipos';

const paginaLotes = paginaV2(saldoV2.extend({ numero_lote: z.string(), caducidad: z.string().nullable() }));

/** Lee todas las páginas de cada producto en tandas de seis. Una página fallida invalida la revisión completa. */
export async function cargarLotesRevision(productos: number[], request: (ruta: string) => Promise<Response>): Promise<LoteRevision[]> {
  const lotes: LoteRevision[] = [];
  async function delProducto(producto: number): Promise<LoteRevision[]> {
    const disponibles: LoteRevision[] = [];
    for (let pagina = 1; ; pagina++) {
      const response = await request(`/api/v2/inventario/productos/${producto}/lotes?caducado=0&per_page=100&page=${pagina}`);
      if (!response.ok) throw new Error('No se pudieron leer los lotes.');
      const parsed = paginaLotes.safeParse(await response.json());
      if (!parsed.success) throw new Error('Los lotes no tienen el formato esperado.');
      disponibles.push(...parsed.data.data.filter((lote) => /[1-9]/.test(lote.stock_actual_utilizable))
        .map(({ id, numero_lote, caducidad, stock_actual_utilizable }) => ({ id, numero_lote, caducidad, stock_actual_utilizable, producto_id: producto })));
      if (pagina >= parsed.data.pagination.last_page) return disponibles;
    }
  }
  for (let inicio = 0; inicio < productos.length; inicio += 6) {
    lotes.push(...(await Promise.all(productos.slice(inicio, inicio + 6).map(delProducto))).flat());
  }
  return lotes;
}
