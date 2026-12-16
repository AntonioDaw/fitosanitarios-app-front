import assert from 'node:assert/strict';
import test from 'node:test';
import { diferenciaFisica, etiquetaMovimiento, operaciones } from '../app/lib/inventario/operaciones.ts';

test('calcula diferencias exactas positivas, negativas y sin cambios', () => {
  assert.equal(diferenciaFisica('999999999999,999999', '999999999999.999998'), '0.000001');
  assert.equal(diferenciaFisica('0', '0.000001'), '-0.000001');
  assert.equal(diferenciaFisica('1,5', '1.500000'), '0.000000');
  assert.equal(diferenciaFisica('-1', '1'), null);
});
test('conserva la versión del recuento y distingue la baja parcial de la completa', () => {
  assert.deepEqual(operaciones.parse({tipo:'ajuste', existencia_fisica:'2,05', saldo_version:12, motivo:' Recuento ', adquisicion_id:5}),
    {tipo:'ajuste', existencia_fisica:'2.05', saldo_version:12, motivo:'Recuento', adquisicion_id:5});
  assert.equal(operaciones.safeParse({tipo:'baja_lote', cantidad:'0', motivo:'Caducidad'}).success, false);
  assert.deepEqual(operaciones.parse({tipo:'baja_lote', motivo:'Caducidad'}), {tipo:'baja_lote', motivo:'Caducidad'});
  assert.equal(operaciones.safeParse({tipo:'baja_producto', motivo:' '}).success, false);
});
test('el signo distingue ajustes y el origen distingue reintegros', () => {
  assert.equal(etiquetaMovimiento('ajuste','-0.1'),'Ajuste negativo');
  assert.equal(etiquetaMovimiento('ajuste','0.1'),'Ajuste positivo');
  assert.equal(etiquetaMovimiento('anulacion','0.1'),'Reintegro por anulación');
});
