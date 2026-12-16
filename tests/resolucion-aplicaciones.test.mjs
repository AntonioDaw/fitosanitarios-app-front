import assert from 'node:assert/strict';
import test from 'node:test';
import { prepararManual, sumarImportes, validarManual } from '../app/lib/aplicaciones/revision-consumos.ts';
import { aprobar, previsualizacionManual } from '../app/lib/aplicaciones/v2-esquemas.ts';

const lotes = [
  { id: 8, producto_id: 3, numero_lote: 'LOTE-A', caducidad: null, stock_actual_utilizable: '2.250000' },
  { id: 9, producto_id: 3, numero_lote: 'LOTE-B', caducidad: '2029-01-01', stock_actual_utilizable: '2.000000' },
  { id: 10, producto_id: 4, numero_lote: 'LOTE-C', caducidad: null, stock_actual_utilizable: '1.000000' },
];
const consumos = [
  { id: 4, parcela: 1, producto: 3, cantidad: '1.125000' },
  { id: 7, parcela: 2, producto: 3, cantidad: '2.000000' },
];

test('agrupa las partidas FIFO por consumo y lote sin perder precisión', () => {
  const linea = { consumo_id: 4, parcela_id: 1, producto_id: 3, lote_id: 8, moneda: 'EUR', coste: '12.30', partida_id: 1, adquisicion_id: 1 };
  let clave = 0;
  const manual = prepararManual([
    { ...linea, cantidad: '1.000000' }, { ...linea, partida_id: 2, cantidad: '0.125000' },
    { ...linea, consumo_id: 7, parcela_id: 2, lote_id: 9, cantidad: '2.000000' },
  ], () => ++clave);
  assert.deepEqual(manual[4], [{ clave: 1, lote: '8', cantidad: '1.125000' }]);
  assert.deepEqual(validarManual(consumos, lotes, manual).errores, []);
});

test('comprueba cobertura exacta, compatibilidad y saldo compartido entre parcelas', () => {
  const exceso = validarManual(consumos, lotes, {
    4: [{ clave: 1, lote: '8', cantidad: '1,125' }],
    7: [{ clave: 2, lote: '8', cantidad: '2' }],
  });
  assert.match(exceso.errores.join(' '), /LOTE-A.*saldo utilizable compartido/);
  const reparto = validarManual(consumos, lotes, {
    4: [{ clave: 1, lote: '8', cantidad: '1.125' }],
    7: [{ clave: 2, lote: '8', cantidad: '1.125' }, { clave: 3, lote: '9', cantidad: '0.875000' }],
  });
  assert.deepEqual(reparto.errores, []);
  assert.equal(reparto.pendientes[7], '0.000000');
  const incompleto = validarManual(consumos, lotes, { 4: [{ clave: 1, lote: '10', cantidad: '1.125' }] });
  assert.match(incompleto.errores.join(' '), /lote utilizable del producto/);
  assert.equal(incompleto.pendientes[4], '1.125000');
});

test('suma únicamente los importes de Laravel con los céntimos exactos', () => {
  assert.deepEqual(sumarImportes([
    { moneda: 'EUR', coste: '999999999999999999.98' },
    { moneda: 'EUR', coste: '0.03' },
  ]), [{ moneda: 'EUR', coste: '1000000000000000000.01' }]);
});

test('exige una valoración revisada para aprobar manualmente y la excluye de la consulta', () => {
  const seleccion = { modo: 'manual', asignaciones: [{ consumo_id: 4, lote_id: 8, cantidad: '1.125000' }] };
  const huella = 'a'.repeat(64);
  assert.equal(previsualizacionManual.safeParse(seleccion).success, true);
  assert.equal(aprobar.safeParse({ ...seleccion, propuesta_id: huella }).success, false);
  assert.equal(aprobar.safeParse({ ...seleccion, propuesta_id: huella, valoracion_id: huella }).success, true);
  assert.equal(aprobar.safeParse({ ...seleccion, propuesta_id: huella, valoracion_id: 'caducada' }).success, false);
});
