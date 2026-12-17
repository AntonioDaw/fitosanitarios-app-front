import assert from 'node:assert/strict';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { cargarLotesRevision } from '../app/lib/aplicaciones/revision-lotes.ts';

const productos = Array.from({ length: 50 }, (_, index) => index + 1);
const lotesPorProducto = 250;

function respuesta(producto, pagina) {
  const desde = (pagina - 1) * 100;
  const data = Array.from({ length: Math.min(100, lotesPorProducto - desde) }, (_, index) => {
    const numero = desde + index + 1;
    return { id: producto * 1000 + numero, unidad_base: 'kg', numero_lote: `P${producto}-L${numero}`,
      caducidad: null, stock_fisico: '1.000000', stock_actual_utilizable: numero % 10 === 0 ? '0.000000' : '1.000000' };
  });
  return new Response(JSON.stringify({ data, pagination: { current_page: pagina, last_page: 3, total: lotesPorProducto } }), { status: 200 });
}

test('50 productos y 250 lotes por producto recorren todas las páginas sin duplicados ni truncamiento', async (t) => {
  let solicitudes = 0;
  let simultaneas = 0;
  let maximo = 0;
  const tiempos = [];
  for (let muestra = 0; muestra < 3; muestra++) {
    const inicio = performance.now();
    const lotes = await cargarLotesRevision(productos, async (ruta) => {
      solicitudes++;
      simultaneas++;
      maximo = Math.max(maximo, simultaneas);
      await new Promise((resolve) => setTimeout(resolve, 5));
      simultaneas--;
      const { pathname, searchParams } = new URL(ruta, 'http://isolated.test');
      return respuesta(Number(pathname.match(/productos\/(\d+)/)?.[1]), Number(searchParams.get('page')));
    });
    tiempos.push(Number((performance.now() - inicio).toFixed(1)));
    assert.equal(lotes.length, 11250);
    assert.equal(new Set(lotes.map((lote) => lote.id)).size, lotes.length);
    assert.equal(lotes.filter((lote) => lote.producto_id === 50).length, 225);
  }
  assert.equal(solicitudes, 450);
  assert.ok(maximo <= 6);
  t.diagnostic(JSON.stringify({ productos: 50, lotesSinteticos: 12500, solicitudesPorRevision: 150,
    lotesUtilizables: 11250, concurrenciaMaxima: maximo, tiemposMs: tiempos }));
});

test('un fallo en una página posterior impide devolver una revisión parcial', async () => {
  await assert.rejects(cargarLotesRevision([1, 2], async (ruta) => {
    const url = new URL(ruta, 'http://isolated.test');
    if (url.pathname.includes('/2/') && url.searchParams.get('page') === '2') return new Response(null, { status: 503 });
    return respuesta(1, Number(url.searchParams.get('page')));
  }), /No se pudieron leer/);
});
