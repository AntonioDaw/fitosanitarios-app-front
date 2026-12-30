import assert from 'node:assert/strict';
import test from 'node:test';
import { caducidadSchema, minimoSchema, productoAlta, productoDatos, recepcionSchema } from '../app/lib/inventario/v2-schemas.ts';
import { productoSchema } from '../app/lib/productos/productoSchema.ts';
import { conservarRecepcion, recuperarRecepcion } from '../app/lib/inventario/recepcion-borrador.ts';

const producto = { nombre: 'Producto de prueba', sustancia_activa: 'Agua', precio: '123,40', uso: '' };
const recepcion = {
  producto_id: '1', proveedor_id: '2', numero_lote: 'ABC', cantidad: '0,123', escala: 'milesima',
  precio_total: '999999999999999999,99', fecha_adquisicion: '2026-12-15', caducidad: '', observaciones: '',
};

test('exige unidad y respeta la presentación y los céntimos en el catálogo', () => {
  assert.equal(productoAlta.parse({ ...producto, presentacion: 'liquido', unidad_base: 'l' }).precio, '123.4');
  assert.equal(productoAlta.parse({ ...producto, presentacion: 'polvo', unidad_base: 'kg' }).unidad_base, 'kg');
  assert.equal(productoAlta.safeParse({ ...producto, presentacion: 'polvo', unidad_base: 'l' }).success, false);
  assert.equal(productoAlta.safeParse({ ...producto, presentacion: '' }).success, false);
});

test('el uso admite 255 caracteres Unicode sin recortar el texto en altas y ediciones', () => {
  const datos = { ...producto, presentacion: 'grano', unidad_base: 'kg', precio: '12.30', uso: '🌱'.repeat(255) };
  for (const esquema of [productoAlta, productoDatos, productoSchema]) {
    assert.equal(esquema.parse(datos).uso, datos.uso);
    const exceso = esquema.safeParse({ ...datos, uso: datos.uso + 'ñ' });
    assert.equal(exceso.success, false);
    assert.deepEqual(exceso.error.flatten().fieldErrors.uso, ['El uso admite hasta 255 caracteres.']);
  }
  assert.equal(productoDatos.parse({ ...datos, uso: '' }).uso, null);
});

test('convierte las milésimas exactamente y mantiene los importes como texto', () => {
  const entrada = recepcionSchema.parse(recepcion);
  assert.equal(entrada.cantidad, '0.000123');
  assert.equal(entrada.precio_total, '999999999999999999.99');
  assert.equal(entrada.moneda, 'EUR');
  assert.equal(recepcionSchema.parse({ ...recepcion, cantidad: '2500' }).cantidad, '2.5');
  for (const invalida of ['0', '1e3', '-5', '0,0001']) {
    assert.equal(recepcionSchema.safeParse({ ...recepcion, cantidad: invalida }).success, false);
  }
  assert.equal(recepcionSchema.safeParse({ ...recepcion, precio_total: '19.999' }).success, false);
  assert.equal(recepcionSchema.safeParse({ ...recepcion, cantidad: '0,1234' }).success, false);
  assert.equal(recepcionSchema.safeParse({ ...recepcion, precio_total: '1000000000000000000' }).success, false);
});

test('admite retirar el mínimo y la caducidad y conserva la versión de rectificación', () => {
  assert.equal(minimoSchema.parse({ stock_minimo: '' }).stock_minimo, null);
  assert.equal(minimoSchema.parse({ stock_minimo: '1,250000' }).stock_minimo, '1.25');
  assert.deepEqual(caducidadSchema.parse({ caduca_el: '', caducidad_version: '27', motivo: 'Revisión' }),
    { caduca_el: null, caducidad_version: 27, motivo: 'Revisión' });
  assert.equal(caducidadSchema.safeParse({ caduca_el: '2026-02-31', caducidad_version: '27', motivo: '' }).success, false);
});

test('recupera clave y datos ante resultados inciertos y libera el borrador al confirmarse', () => {
  const original = { clave: '7629568d-90a0-4d4a-9bd6-c794bcf79684', valores: recepcion };
  assert.deepEqual(recuperarRecepcion(JSON.stringify(original)), original);
  assert.throws(() => recuperarRecepcion(JSON.stringify({ ...original, valores: { cantidad: 1 } })));
  assert.equal(conservarRecepcion({ ok: false, incierto: true, estado: 503 }), true);
  assert.equal(conservarRecepcion({ ok: false, estado: 401 }, true), true);
  assert.equal(conservarRecepcion({ ok: false, estado: 409, codigo: 'CLAVE_IDEMPOTENCIA_REUTILIZADA' }), true);
  assert.equal(conservarRecepcion({ ok: false, estado: 409, codigo: 'CADUCIDAD_LOTE_INCOMPATIBLE' }), false);
  assert.equal(conservarRecepcion({ ok: false, estado: 422 }), false);
  assert.equal(conservarRecepcion({ ok: true }), false);
});
