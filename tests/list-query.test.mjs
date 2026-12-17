import assert from 'node:assert/strict';
import test from 'node:test';
import { listHref, parseListQuery } from '../app/lib/catalogo/list-query.ts';

test('los filtros de listados validan página, longitud y caracteres de URL', () => {
  assert.deepEqual(parseListQuery({ search: 'norte & sur', page: '2' }), { search: 'norte & sur', page: 2 });
  for (const page of ['0', '-1', '1e3', '2.5', '01', '9007199254740992']) {
    assert.equal(parseListQuery({ page }).page, 1);
  }
  assert.equal(parseListQuery({ search: 'x'.repeat(300) }).search.length, 255);
  assert.equal(parseListQuery({ search: ['a', 'b'], page: ['1', '2'] }).search, '');
  assert.equal(listHref('/dashboard/usuarios', 'norte & sur', 2), '/dashboard/usuarios?search=norte+%26+sur&page=2');
  assert.equal(listHref('/dashboard/parcelas', '', 1), '/dashboard/parcelas');
});
