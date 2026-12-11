import assert from 'node:assert/strict';
import test from 'node:test';
import { laravelIconSrc } from '../app/lib/laravel-icons.ts';

test('usa la misma ruta pública con Laravel en Docker o desplegado', () => {
  for (const source of [
    'http://backend:8000/icons/fresa.png',
    'https://laravel.example.test/icons/fresa.png',
    '/icons/fresa.png',
  ]) {
    assert.equal(laravelIconSrc(source), '/api/laravel-icons/fresa.png');
  }
});

test('descarta rutas ajenas a los iconos y nombres no válidos', () => {
  for (const source of ['http://backend:8000/api/me', '/icons/fresa.svg', '/icons/sub/fresa.png', '/icons/fresa%2F.png', 'http://[']) {
    assert.equal(laravelIconSrc(source), null);
  }
});
