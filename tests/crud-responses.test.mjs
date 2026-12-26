import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmDelete, formFailure, parseRouteId, readBody, readData, userDeletePermission, validId } from '../app/lib/crud-responses.ts';
import { cultivoResource, pageResource, parcelaResource, userResource } from '../app/lib/legacy-contracts.ts';
import { rolParaFormulario, usuarioCreateSchema, usuarioUpdateSchema } from '../app/lib/usuarios/UsuarioSchema.ts';
import { parcelaSchema } from '../app/lib/parcelas/parcelaSchema.ts';

const response = (status, body = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json' },
});

test('una baja solo se confirma con éxito HTTP y conserva 401/403/404/409/422', async () => {
  assert.deepEqual(await confirmDelete(() => Promise.resolve(response(200))), { ok: true });
  for (const status of [401, 403, 404, 409, 422, 503]) {
    const result = await confirmDelete(() => Promise.resolve(response(status, { message: 'Rechazada' })));
    assert.equal(result.ok, false);
    assert.equal(result.status, status);
    assert.ok(result.message);
  }
  const network = await confirmDelete(() => Promise.reject(new Error('secreto de red')));
  assert.equal(network.ok, false);
  assert.doesNotMatch(network.message, /secreto/);
  assert.equal((await confirmDelete(() => Promise.resolve(response(409, { message: 'Debe conservarse al menos un administrador activo.' })))).message,
    'Debe conservarse al menos un administrador activo.');
});

test('la protección de la baja de usuarios distingue roles, cuenta propia e ID inválido', () => {
  assert.deepEqual(userDeletePermission('admin', '2', 3), { ok: true });
  assert.equal(userDeletePermission('user', '2', 3).status, 403);
  assert.equal(userDeletePermission(undefined, undefined, 3).ok, false);
  assert.equal(userDeletePermission('admin', undefined, 3).status, 401);
  assert.equal(userDeletePermission('admin', '2', 2).ok, false);
  assert.equal(userDeletePermission('admin', '2', Number.NaN).ok, false);
  assert.equal(validId(1), true);
  for (const id of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) assert.equal(validId(id), false);
  assert.equal(parseRouteId('42'), 42);
  for (const value of ['0', '-1', '1e3', '1.5', '01', 'abc', '9007199254740992']) {
    assert.equal(parseRouteId(value), null);
  }
});

test('el alta exige contraseña; la edición puede conservarla y normaliza el rol de lectura', () => {
  const datos = { name: 'Usuario', email: 'u@example.test', role: 'user' };
  assert.equal(usuarioCreateSchema.safeParse(datos).success, false);
  assert.equal(usuarioCreateSchema.safeParse({ ...datos, password: '1234567' }).success, false);
  assert.equal(usuarioCreateSchema.safeParse({ ...datos, password: '12345678' }).success, true);
  assert.equal(usuarioUpdateSchema.safeParse(datos).success, true);
  assert.equal(usuarioUpdateSchema.safeParse({ ...datos, role: 'Administrador' }).success, false);
  assert.equal(rolParaFormulario('Administrador'), 'admin');
  assert.equal(rolParaFormulario('Trabajador'), 'user');
});

test('los errores 422 conservan campos; 409 conserva mensaje; 5xx oculta detalles', async () => {
  const rejected = await formFailure(response(422, { message: 'Errores de validación.', errors: { email: ['Duplicado'] } }));
  assert.deepEqual(rejected.errors, { email: ['Duplicado'] });
  assert.equal(rejected.message, 'Errores de validación.');
  assert.equal((await formFailure(response(409, { message: 'Estado modificado' }))).message, 'Estado modificado');
  const server = await formFailure(response(503, { message: 'SQL interno' }));
  assert.doesNotMatch(server.message, /SQL/);
  assert.deepEqual((await formFailure(response(422, { errors: 'malformado' }))).errors, {});
});

test('las lecturas distinguen vacío, 404, error de red y respuesta malformada', async () => {
  const user = { id: 2, name: 'Ana', email: 'ana@example.test', role: 'Administradora' };
  await assert.rejects(readData(response(200, { data: user }), userResource), /formato esperado/);
  await assert.rejects(readData(response(404), userResource), { status: 404 });
  await assert.rejects(readBody(response(503), pageResource(cultivoResource)), { status: 503 });
  assert.deepEqual((await readBody(response(200, { data: [], pagination: { last_page: 1 } }), pageResource(userResource))).data, []);
  await assert.rejects(readBody(response(200, []), pageResource(userResource)), /formato esperado/);
  const parcela = { id: 1, nombre: 'Norte', numero_parcela: 1, n_sectores: 0, activo: true, ultimo_cambio_estado: null, sectors: [] };
  assert.equal((await readData(response(200, { data: parcela }), parcelaResource)).id, 1);
  assert.equal(parcelaSchema.safeParse({ nombre: 'Norte', numero_parcela: 'abc', area: 0, n_sectores: 0 }).success, false);
});
