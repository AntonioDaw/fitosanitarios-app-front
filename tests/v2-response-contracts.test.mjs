import assert from 'node:assert/strict';
import test from 'node:test';
import { z } from 'zod';
import { anulacionV2, aplicacionCriticaV2, aprobacionV2, leerDatosV2, leerErrorV2, paginaV2, previsualizacionVariedadesV2, propuestaManualV2, propuestaV2, recepcionV2, stockProductoV2 } from '../app/lib/v2-response-contracts.ts';

const id = 'a'.repeat(64);
const asignacion = { consumo_id: 1, parcela_id: 1, producto_id: 1, lote_id: 2, partida_id: 3,
  adquisicion_id: null, cantidad: '1.000000', moneda: 'EUR', coste: '2.00' };
const propuesta = { propuesta_id: id, asignaciones: [asignacion], faltantes: [], coste_estimado: [{ moneda: 'EUR', coste: '2.00' }] };

test('solo confirma una recepción con los cinco identificadores del contrato', () => {
  const datos = { operacion_id: 3, id: 4, lote_id: 5, partida_id: 6, movimiento_id: 7 };
  assert.deepEqual(leerDatosV2({ status: 'success', data: datos }, recepcionV2), datos);
  assert.equal(leerDatosV2({ data: { ...datos, movimiento_id: null } }, recepcionV2), undefined);
  assert.equal(leerDatosV2({ status: 'success' }, recepcionV2), undefined);
});

test('propuesta y valoración manual conservan asignaciones, faltantes y huellas', () => {
  assert.equal(propuestaV2.safeParse(propuesta).success, true);
  assert.equal(propuestaV2.safeParse({ ...propuesta, asignaciones: [{ ...asignacion, cantidad: 1 }] }).success, false);
  const manual = { ...propuesta, valoracion_id: id, costes: { total: [], por_producto: [], por_parcela: [] } };
  assert.equal(propuestaManualV2.safeParse(manual).success, true);
  assert.equal(propuestaManualV2.safeParse({ ...manual, valoracion_id: 'obsoleta' }).success, false);
});

test('aprobación y anulación exigen estado, consumos y cantidades legibles', () => {
  const datos = { id: 8, estado: 'aprobada', parcelas: [{ parcela_id: 1, sectores_ids: [1], consumos: [{ producto_id: 2, cantidad: '1.000000' }],
    variedades_por_sector: [{ sector_id: 1, cultivo_id: null, nombre: null }] }],
    productos: [{ producto_id: 2, cantidad_total: '1.000000' }] };
  assert.equal(aplicacionCriticaV2.safeParse(datos).success, true);
  assert.equal(aplicacionCriticaV2.safeParse({ ...datos, estado: 'desconocido' }).success, false);
  assert.equal(aplicacionCriticaV2.safeParse({ ...datos, estado: 'anulada' }).success, true);
  assert.equal(aplicacionCriticaV2.safeParse({ ...datos, parcelas: [{ parcela_id: 1, sectores_ids: [1], consumos: [], variedades_por_sector: [] }] }).success, false);
  assert.equal(aprobacionV2.safeParse(datos).success, true);
  assert.equal(aprobacionV2.safeParse({ ...datos, estado: 'pendiente' }).success, false);
  assert.equal(anulacionV2.safeParse({ ...datos, estado: 'anulada' }).success, true);
});

test('la copia de variedades corresponde a todos los sectores y admite historia desconocida', () => {
  const parcela = { parcela_id: 2, sectores_ids: [3, 4], variedades_por_sector: [
    { sector_id: 3, cultivo_id: null, nombre: null }, { sector_id: 4, cultivo_id: 7, nombre: 'Variedad histórica' },
  ] };
  const previo = { huella_previsualizacion: id, parcelas: [parcela] };
  assert.equal(previsualizacionVariedadesV2.safeParse(previo).success, true);
  assert.equal(previsualizacionVariedadesV2.safeParse({ ...previo, parcelas: [{ ...parcela, variedades_por_sector: parcela.variedades_por_sector.slice(0, 1) }] }).success, false);
  assert.equal(previsualizacionVariedadesV2.safeParse({ ...previo, parcelas: [{ ...parcela, variedades_por_sector: [
    { sector_id: 3, cultivo_id: 7, nombre: null }, parcela.variedades_por_sector[1],
  ] }] }).success, false);
});

test('409 y 422 malformados no exponen detalles; 5xx no necesita cuerpo', () => {
  assert.deepEqual(leerErrorV2({ code: 'STOCK_INSUFICIENTE', faltantes: [{ consumo_id: 1, parcela_id: 1,
    producto_id: 2, lote_id: null, requerida: '1.000000', utilizable: '0.000000', faltante: '1.000000' }] }).code, 'STOCK_INSUFICIENTE');
  assert.deepEqual(leerErrorV2({ errors: { cantidad: ['Inválida'] } }).errors, { cantidad: ['Inválida'] });
  assert.equal(leerErrorV2({ errors: { cantidad: 'interno' } }), undefined);
  assert.equal(leerErrorV2({ errors: { cantidad: [42] } }), undefined);
  assert.equal(leerDatosV2({ data: null }, z.object({ id: z.number() })), undefined);
});

test('el saldo paginado distingue cero, déficit y una respuesta incompleta', () => {
  const item = { id: 1, nombre: 'Producto', unidad_base: 'kg', stock_fisico: '0.000000',
    stock_actual_utilizable: '0.000000', consumo_pendiente: '1.000000', stock_tras_aprobacion: '-1.000000',
    stock_minimo: null, bajo_minimo_actual: false, estado_inventario: 'deficit_proyectado' };
  const pagina = { data: [item], pagination: { current_page: 1, last_page: 1, total: 1 } };
  assert.equal(paginaV2(stockProductoV2).safeParse(pagina).success, true);
  assert.equal(paginaV2(stockProductoV2).safeParse({ ...pagina, data: [{ ...item, stock_fisico: null }] }).success, false);
});
