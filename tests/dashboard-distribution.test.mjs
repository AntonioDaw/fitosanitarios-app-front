import assert from 'node:assert/strict';
import test from 'node:test';
import { sectorDistribution } from '../app/lib/dashboard-distribution.ts';

test('distribuye sectores de varios tipos sin ocultar tipos vacíos ni nombres largos', () => {
  const groups = sectorDistribution([
    { id: 1, name: 'Fresas de la parcela norte con denominación extensa', count: 2 },
    { id: 2, name: 'Arándanos', count: 1 },
    { id: 3, name: 'Moras', count: 0 },
  ]);
  assert.equal(groups.total, 3);
  assert.deepEqual(groups.items.map(({ count, percent }) => [count, percent]), [[2, 67], [1, 33], [0, 0]]);
  assert.equal(groups.items[0].name, 'Fresas de la parcela norte con denominación extensa');
  assert.equal(groups.items.at(-1).end, 100);
});

test('distingue cero sectores de datos incompletos', () => {
  assert.equal(sectorDistribution([{ id: 1, name: 'Fresas', count: 0 }]).total, 0);
  assert.equal(sectorDistribution([{ id: 1, name: 'Fresas', count: null }]), null);
  assert.deepEqual(sectorDistribution([]), { total: 0, items: [] });
});
