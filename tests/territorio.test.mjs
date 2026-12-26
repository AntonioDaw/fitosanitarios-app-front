import assert from 'node:assert/strict';
import test from 'node:test';
import { parcelaResource, sectorResource } from '../app/lib/legacy-contracts.ts';
import { motivoDesactivacion, plantacion } from '../app/lib/territorio/contratos.ts';
import { parseTerritoryQuery, territoryHref } from '../app/lib/catalogo/list-query.ts';

const sector = { id: 2, numero_sector: 1, numero_parcela: 901, parcela_nombre: 'Parcela A', parcela_id: 1,
  esta_plantado: true, activo: true, disponible: false, cultivo_actual: { id: 3, nombre: 'Variedad' },
  cultivo_ambiguo: false, ultimo_cambio_estado: null };

test('el contrato territorial exige estado, disponibilidad y variedad actual', () => {
  assert.equal(sectorResource.safeParse(sector).success, true);
  assert.equal(sectorResource.safeParse({ ...sector, disponible: undefined }).success, false);
  const parcela = { id: 1, nombre: 'Parcela A', numero_parcela: 901, n_sectores: 1, activo: false,
    ultimo_cambio_estado: null, sectors: [{ id: 2, numero_sector: 1, esta_plantado: true, activo: true,
      disponible: false, cultivo_actual: sector.cultivo_actual, cultivo_ambiguo: false, ultimo_cambio_estado: null }] };
  assert.equal(parcelaResource.safeParse(parcela).success, true);
  assert.equal(parcelaResource.safeParse({ ...parcela, activo: undefined }).success, false);
});

test('plantación múltiple exige IDs únicos y motivo real al desactivar', () => {
  assert.equal(plantacion.safeParse({ parcela_id: 1, cultivo_id: 2, sector_ids: [3, 4] }).success, true);
  for (const ids of [[], [3, 3], [0], [1.5], Array.from({ length: 251 }, (_, i) => i + 1)]) {
    assert.equal(plantacion.safeParse({ parcela_id: 1, cultivo_id: 2, sector_ids: ids }).success, false);
  }
  assert.equal(motivoDesactivacion.safeParse('   ').success, false);
  assert.equal(motivoDesactivacion.safeParse(' Cambio operativo ').data, 'Cambio operativo');
});

test('el filtro territorial conserva búsqueda y página y descarta estados inválidos', () => {
  assert.deepEqual(parseTerritoryQuery({ estado: 'inactivos', page: '2', search: 'A' }), { estado: 'inactivos', page: 2, search: 'A' });
  assert.equal(parseTerritoryQuery({ estado: 'desconocido' }).estado, 'activos');
  assert.equal(territoryHref('/dashboard/parcelas', 'A & B', 2, 'todos'), '/dashboard/parcelas?search=A+%26+B&page=2&estado=todos');
});
