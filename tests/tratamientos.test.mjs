import assert from 'node:assert/strict';
import test from 'node:test';
import { altaTratamiento, coincideReceta, editarReceta, recetaLeida, tratamientoLeido } from '../app/lib/aplicaciones/v2-esquemas.ts';

const producto = { producto_id: 1, dosis_por_litro: '999999999999,999999', unidad_dosis: 'ml/L' };
const entrada = { productos: [producto], motivo: '', version_esperada: 23 };
const linea = { ...producto, nombre: 'Producto', dosis_por_litro: '999999999999.999999', unidad_base: 'l' };
const fecha = '2026-10-25T01:30:00.123456Z';
const version = { id: 23, numero: 2, creada_en: fecha, vigente_desde: fecha, actor_id: 5, motivo: null, productos: [linea] };

test('tratamientos · la precisión y unidad mostradas sobreviven a la publicación', () => {
  const datos = editarReceta.parse(entrada);
  assert.equal(datos.version_esperada, 23);
  assert.equal(datos.productos[0].unidad_dosis, 'ml/L');
  assert.ok(coincideReceta(datos, recetaLeida.parse(version)));
  assert.equal(coincideReceta(datos, { ...version, productos: [{ ...linea, dosis_por_litro: '999999999999.999998' }] }), false);
  assert.equal(coincideReceta(datos, { ...version, productos: [{ ...linea, unidad_base: 'kg', unidad_dosis: 'g/L' }] }), false);
  for (const dosis of ['0', '0.0000000', '2.1234567', '1e-6', '1000000000000']) {
    assert.equal(editarReceta.safeParse({ ...entrada, productos: [{ ...producto, dosis_por_litro: dosis }] }).success, false);
  }
  assert.equal(editarReceta.parse({ ...entrada, productos: [{ ...producto, dosis_por_litro: '0,000001' }] }).productos[0].dosis_por_litro, '0.000001');
});

test('tratamientos · 50 líneas, 100 cultivos, texto Unicode y versión obligatoria', () => {
  const productos = Array.from({ length: 50 }, (_, i) => ({ ...producto, producto_id: i + 1 }));
  const cultivos = Array.from({ length: 100 }, (_, i) => i + 1);
  const alta = { productos, tipo_id: 1, cultivos, descripcion: '🌱'.repeat(4000), motivo: '' };
  assert.ok(altaTratamiento.safeParse(alta).success);
  for (const cambio of [{ productos: [...productos, { ...producto, producto_id: 51 }] }, { cultivos: [1, 1] },
    { cultivos: [...cultivos, 101] }, { descripcion: alta.descripcion + 'x' }]) {
    assert.equal(altaTratamiento.safeParse({ ...alta, ...cambio }).success, false);
  }
  for (const version_esperada of [0, undefined, '2', 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(editarReceta.safeParse({ ...entrada, version_esperada }).success, false);
  }
});

test('tratamientos · rechaza respuestas incompletas, unidades incompatibles y pérdida de precisión', () => {
  for (const cambio of [{ actor_id: null }, { creada_en: 'sin fecha' }, { productos: [] }, { productos: [linea, linea] },
    { productos: [{ ...linea, unidad_dosis: 'g/L' }] }, { productos: [{ ...linea, dosis_por_litro: 2 }] }]) {
    assert.equal(recetaLeida.safeParse({ ...version, ...cambio }).success, false);
  }
  assert.equal(tratamientoLeido.safeParse({ id: 1, receta: version }).success, false);
  const legado = { id: 1, tipo_id: 1, descripcion: null, estado: 2, finalizado_en: null, cultivos: [], receta: version };
  assert.equal(tratamientoLeido.parse(legado).descripcion, '');
});
