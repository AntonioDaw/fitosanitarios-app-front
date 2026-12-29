import { expect, test, type Page } from '@playwright/test';

const password = process.env.E2E_PASSWORD!;
const evidence = '../docs/visual-evidence/7.3.4';

async function entrar(page: Page, role: 'admin' | 'user' = 'admin') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(role === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 });
}

async function crearParcela(page: Page, nombre: string, numero: string) {
  await page.goto('/dashboard/parcelas/create');
  await page.locator('input[name="nombre"]').fill(nombre);
  await page.locator('input[name="numero_parcela"]').fill(numero);
  await page.locator('input[name="area"]').fill('1');
  await page.locator('input[name="n_sectores"]').fill('2');
  await page.getByRole('button', { name: 'Guardar Parcela' }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas$/);
}

test('cultivos: alta, validación, edición, búsqueda, vacío y pantallas adaptables', async ({ page }) => {
  test.setTimeout(150_000);
  await entrar(page);
  await page.goto('/dashboard/cultivos');
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Cultivos', level: 1 })).toBeVisible();
    await page.screenshot({ path: `${evidence}/cultivos-list-${width}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 768, height: 900 });
  await page.getByRole('searchbox', { name: 'Buscar cultivo' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Plantar', exact: true })).toBeFocused();
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.getBoundingClientRect().width)).toBeLessThanOrEqual(768);
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.getByRole('link', { name: 'Crear cultivo' }).click();
  await page.getByLabel('Nombre del cultivo').fill('123');
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByRole('button', { name: 'Crear Cultivo' }).click();
  await expect(page.getByText('El nombre solo puede contener letras y espacios')).toBeVisible();
  await expect(page.getByLabel('Tipo de cultivo')).toHaveValue(/\d+/);
  await page.getByLabel('Nombre del cultivo').fill('Variedad Visual E E');
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: `${evidence}/cultivos-create-${width}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.getByRole('button', { name: 'Crear Cultivo' }).click();
  await expect(page).toHaveURL(/\/dashboard\/cultivos$/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('searchbox', { name: 'Buscar cultivo' }).fill('Variedad Visual E E');
  await expect(page).toHaveURL(/search=Variedad/, { timeout: 15_000 });
  await expect(page.getByText('Variedad Visual E E').first()).toBeVisible();
  await page.getByRole('link', { name: 'Editar Variedad Visual E E' }).click();
  await expect(page).toHaveURL(/\/dashboard\/cultivos\/\d+\/edit$/, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Editar cultivo' })).toBeVisible();
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: `${evidence}/cultivos-edit-${width}.png`, fullPage: true });
  }
  await page.getByLabel('Nombre del cultivo').fill(`Variedad ${'L'.repeat(180)}`);
  await page.getByRole('button', { name: 'Actualizar Cultivo' }).click();
  await expect(page).toHaveURL(/\/dashboard\/cultivos$/);
  await page.getByRole('searchbox', { name: 'Buscar cultivo' }).fill('Variedad L');
  await expect(page).toHaveURL(/search=Variedad/, { timeout: 15_000 });
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page.getByRole('heading', { name: /^Variedad L{180}$/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: `${evidence}/cultivos-long-390.png`, fullPage: true });
  await page.getByRole('searchbox', { name: 'Buscar cultivo' }).fill('Inexistente Visual');
  await expect(page.getByText('No hay cultivos para esta búsqueda.')).toBeVisible();
  for (const suffix of 'ABCDEFGHIJ') {
    await page.goto('/dashboard/cultivos/create');
    await page.getByLabel('Nombre del cultivo').fill(`Variedad Paginada ${suffix}`);
    await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
    await page.getByRole('button', { name: 'Crear Cultivo' }).click();
    await expect(page).toHaveURL(/\/dashboard\/cultivos$/, { timeout: 15_000 });
  }
  await expect(page.getByText('Página 1 de 2')).toBeVisible();
  await page.getByRole('navigation', { name: 'Páginas de cultivos' }).getByRole('button', { name: 'Siguiente' }).click();
  await expect(page.getByText('Página 2 de 2')).toBeVisible();
});

test('plantación: cambios dependientes, selección total, envío único y conflicto', async ({ page }) => {
  test.setTimeout(150_000);
  await entrar(page);
  await crearParcela(page, 'Parcela Cultivos E E', '988');
  await crearParcela(page, 'Parcela Cultivos F F', '989');
  await page.goto('/dashboard/cultivos/plantar');
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await page.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela Cultivos E E (#988)' });
  await page.getByLabel('Sector 1', { exact: true }).check();
  await expect(page.getByText('1 sector seleccionado')).toBeVisible();
  await page.getByLabel('Variedad').selectOption('');
  await expect(page.getByText('0 sectores seleccionados')).toBeVisible();
  await page.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await page.getByLabel('Seleccionar todos los sectores vacíos disponibles').check();
  await expect(page.getByText('2 sectores seleccionados')).toBeVisible();
  await page.getByLabel('Seleccionar todos los sectores vacíos disponibles').uncheck();
  await expect(page.getByText('0 sectores seleccionados')).toBeVisible();
  await page.getByLabel('Sector 1', { exact: true }).check();
  await page.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela Cultivos F F (#989)' });
  await expect(page.getByText('0 sectores seleccionados')).toBeVisible();
  await page.getByLabel('Tipo de cultivo').selectOption('');
  await expect(page.getByLabel('Variedad')).toBeDisabled();
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await page.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela Cultivos E E (#988)' });
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: `${evidence}/plantacion-${width}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.getByLabel('Seleccionar todos los sectores vacíos disponibles').check();
  const second = await page.context().newPage();
  await second.goto('/dashboard/cultivos/plantar');
  await second.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await second.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await second.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela Cultivos E E (#988)' });
  await second.getByLabel('Sector 1', { exact: true }).check();
  await second.getByRole('button', { name: 'Plantar sector', exact: true }).click();
  await expect(second.getByText('Operación confirmada.', { exact: true })).toBeVisible();
  await second.close();
  await page.getByRole('button', { name: 'Plantar 2 sectores' }).click();
  await expect(page.getByText(/ya está plantado|estado cambió/)).toBeVisible();
  await expect(page.getByLabel('Sector 1', { exact: true })).toHaveCount(0);
  await page.getByLabel('Sector 2', { exact: true }).check();
  await page.getByRole('button', { name: 'Plantar sector', exact: true }).click();
  await expect(page.getByText('Operación confirmada.', { exact: true })).toBeVisible();
});

test('trabajador: cultivos y plantación denegados', async ({ page }) => {
  await entrar(page, 'user');
  for (const route of ['/dashboard/cultivos', '/dashboard/cultivos/create', '/dashboard/cultivos/1/edit', '/dashboard/cultivos/plantar']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/nopermitido$/);
  }
});

test('cultivos: error recuperable y carga visible', async ({ page }) => {
  await entrar(page);
  await page.context().addCookies([{ name: 'e2e_cultivos_fault', value: 'query', url: process.env.E2E_BASE_URL! }]);
  await page.goto('/dashboard/cultivos');
  await expect(page.getByRole('heading', { name: 'No se pudieron cargar los cultivos' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_cultivos_fault' });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: 'Cultivos', level: 2 })).toBeVisible();
  await page.context().addCookies([{ name: 'e2e_cultivos_fault', value: 'loading', url: process.env.E2E_BASE_URL! }]);
  await page.goto('/dashboard/parcelas');
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Cultivos' }).click();
  await expect(page.getByRole('status', { name: 'Cargando cultivos' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_cultivos_fault' });
});

test('plantación: resultado incierto solicita actualizar la selección', async ({ page }) => {
  await entrar(page);
  await crearParcela(page, 'Parcela Cultivos Incierta', '987');
  await page.goto('/dashboard/cultivos/plantar');
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await page.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela Cultivos Incierta (#987)' });
  await page.getByLabel('Sector 1', { exact: true }).check();
  await page.route('**/dashboard/cultivos/plantar', async (route) => {
    if (route.request().method() === 'POST') await route.abort('failed');
    else await route.continue();
  });
  await page.getByRole('button', { name: 'Plantar sector', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'No se recibió confirmación' }).first()).toBeVisible();
  await expect(page.getByText('0 sectores seleccionados')).toBeVisible();
  await page.unroute('**/dashboard/cultivos/plantar');
});
