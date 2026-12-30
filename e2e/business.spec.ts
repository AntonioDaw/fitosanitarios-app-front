import { expect, test, type Page } from '@playwright/test';

const password = process.env.E2E_PASSWORD!;
const liquid = 'Producto líquido sintético';
const solid = 'Producto sólido sintético';

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

async function stock(page: Page, product: string) {
  await page.goto('/dashboard/inventario');
  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: product }) });
  await expect(row).toBeVisible();
  return {
    physical: Number(await row.getByRole('cell').nth(2).innerText()),
    usable: Number(await row.getByRole('cell').nth(3).innerText()),
  };
}

test('recepción idempotente, aplicación, aprobación y anulación concilian las existencias', async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, 'admin-inventario@example.test');
  const initialLiquid = await stock(page, liquid);
  const initialSolid = await stock(page, solid);
  const productHref = await page.getByRole('link', { name: liquid }).getAttribute('href');
  expect(productHref).toBeTruthy();
  await page.getByRole('link', { name: liquid }).click();
  await page.getByRole('link', { name: 'Registrar recepción' }).click();

  const lot = `E2E-${crypto.randomUUID().slice(0, 8)}`;
  await page.getByLabel('Proveedor').selectOption({ label: 'Proveedor sintético A' });
  await page.getByLabel('Número de lote').fill(lot);
  await page.getByLabel('Cantidad adquirida').fill('2');
  await page.getByLabel('Precio total (EUR)').fill('10');

  // El servidor procesa la primera solicitud, pero el navegador pierde su respuesta.
  // El formulario conserva la misma clave para consultar el resultado mediante un reintento.
  let dropped = false;
  await page.route('**/dashboard/inventario/recepcion/*', async (route) => {
    if (dropped || route.request().method() !== 'POST') return route.continue();
    dropped = true;
    const response = await route.fetch();
    expect(response.ok()).toBeTruthy();
    await route.abort('failed');
  });
  await page.getByRole('button', { name: 'Registrar recepción' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Conservamos los datos y la clave' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar mediante reintento' }).click();
  await expect(page.getByRole('status').filter({ hasText: /recepción|adquisición/i })).toBeVisible();
  await page.unrouteAll({ behavior: 'wait' });
  expect(dropped).toBeTruthy();

  expect(await stock(page, liquid)).toEqual({
    physical: initialLiquid.physical + 2,
    usable: initialLiquid.usable + 2,
  });
  await page.getByRole('link', { name: liquid }).click();
  await expect(page.getByRole('row').filter({ hasText: lot })).toContainText('2.000000');
  await page.goto(`${productHref}/historial/adquisiciones`);
  await expect(page.getByRole('row').filter({ hasText: lot })).toHaveCount(1);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, 'campo-inventario@example.test');
  await page.goto('/dashboard/aplicaciones/nueva');
  await page.getByRole('combobox', { name: 'Tratamiento' }).selectOption({ label: 'Tratamiento sintético versionado' });
  await page.getByLabel('Hora real en Madrid (si la conoces)').fill('00:00');
  await page.getByRole('button', { name: 'Consultar parcelas compatibles' }).click();
  await expect(page.getByText('Receta aplicable: versión 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Añadir Parcela sintética A' }).click();
  await page.getByRole('button', { name: 'Seleccionar parcela completa' }).click();
  await page.getByLabel('Litros de agua en Parcela sintética A').fill('100');
  await page.getByRole('button', { name: 'Previsualizar consumos' }).click();
  await expect(page.getByRole('region', { name: 'Previsualización' })).toContainText('0.300000');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Confirmar registro' }).click();
  await expect(page.getByRole('heading', { name: /Aplicación #\d+ · Pendiente/ })).toBeVisible();
  const applicationUrl = page.url();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, 'admin-inventario@example.test');
  await page.goto(applicationUrl);
  await page.getByRole('button', { name: 'Consultar propuesta FIFO' }).click();
  await expect(page.getByRole('heading', { name: 'Propuesta FIFO · Completa' })).toBeVisible();
  await page.getByRole('button', { name: 'Revisar aprobación' }).click();
  await expect(page.getByText('Coste total estimado', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar aprobación' }).click();
  await expect(page.getByRole('heading', { name: /Aplicación #\d+ · Aprobada/ })).toBeVisible();
  expect(await stock(page, liquid)).toEqual({
    physical: initialLiquid.physical + 1.7,
    usable: initialLiquid.usable + 1.7,
  });
  expect(await stock(page, solid)).toEqual({
    physical: initialSolid.physical - 0.2,
    usable: initialSolid.usable - 0.2,
  });

  await page.goto(applicationUrl);
  await page.getByLabel('Modalidad de anulación').selectOption('con_reintegro');
  await page.getByLabel('Motivo de anulación').fill('Corrección sintética E2E');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Confirmar anulación' }).click();
  await expect(page.getByRole('heading', { name: /Aplicación #\d+ · Anulada/ })).toBeVisible();
  expect(await stock(page, liquid)).toEqual({
    physical: initialLiquid.physical + 2,
    usable: initialLiquid.usable + 2,
  });
  expect(await stock(page, solid)).toEqual(initialSolid);
});
