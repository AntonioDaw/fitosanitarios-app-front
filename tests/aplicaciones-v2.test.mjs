import assert from 'node:assert/strict';
import test from 'node:test';
import { altaTratamiento, aplicacion, instantesMadrid } from '../app/lib/aplicaciones/v2-esquemas.ts';
import { nombreVariedadRegistrada } from '../app/lib/aplicaciones/v2-tipos.ts';

test('la variedad histórica desconocida nunca se deduce de la plantación actual', () => {
  assert.equal(nombreVariedadRegistrada(null), 'Variedad no registrada');
  assert.equal(nombreVariedadRegistrada('Variedad guardada'), 'Variedad guardada');
});

test('la hora de Madrid conserva ambos instantes del cambio de otoño y descarta la hora inexistente', () => {
  assert.deepEqual(instantesMadrid('2026-10-25', '02:30'), ['2026-10-25T02:30:00+01:00', '2026-10-25T02:30:00+02:00']);
  assert.deepEqual(instantesMadrid('2026-03-29', '02:30'), []);
  assert.deepEqual(instantesMadrid('2026-07-01', '14:45'), ['2026-07-01T14:45:00+02:00']);
});

test('valida dosis positivas, conserva decimales y rechaza productos repetidos', () => {
  const entrada = { tipo_id: 1, descripcion: 'Tratamiento mixto', cultivos: [1], motivo: '',
    productos: [{ producto_id: 1, dosis_por_litro: '1,000001' }, { producto_id: 2, dosis_por_litro: '2' }] };
  assert.deepEqual(altaTratamiento.parse(entrada).productos, [
    { producto_id: 1, dosis_por_litro: '1.000001' }, { producto_id: 2, dosis_por_litro: '2' },
  ]);
  assert.equal(altaTratamiento.safeParse({ ...entrada, productos: [entrada.productos[0], entrada.productos[0]] }).success, false);
  assert.equal(altaTratamiento.safeParse({ ...entrada, productos: [{ producto_id: 1, dosis_por_litro: '0,0000001' }] }).success, false);
});

test('la aplicación valida litros por parcela y rechaza sectores repetidos sin enviar dosis manuales', () => {
  const parcela = { parcela_id: 1, cobertura: 'parcial', sectores_ids: [4], litros_agua: '15,250001' };
  const entrada = { tratamiento_id: 3, fecha_realizacion: '2026-12-15', parcelas: [parcela], observaciones: '' };
  assert.deepEqual(aplicacion.parse(entrada).parcelas[0], { ...parcela, litros_agua: '15.250001' });
  assert.equal(aplicacion.safeParse({ ...entrada, parcelas: [parcela, { ...parcela, parcela_id: 2 }] }).success, false);
  assert.equal(aplicacion.safeParse({ ...entrada, parcelas: [{ ...parcela, litros_agua: '0' }] }).success, false);
});
