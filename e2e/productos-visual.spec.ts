import { expect, test, type Page } from '@playwright/test';

const evidence = '../docs/visual-evidence/7.3.5';
const password = process.env.E2E_PASSWORD!;

async function entrar(page: Page, role: 'admin' | 'user' = 'admin') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(role === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function ancho(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.screenshot({ path: `${evidence}/${name}-${width}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

test('productos: lista, alta, clasificación, edición y baja', async ({ page }) => {
  test.setTimeout(150_000);
  await entrar(page);
  await page.goto('/dashboard/productos?search=Producto%20paginado%20E2E');
  await expect(page.getByText('Sin clasificar').first()).toBeVisible();
  for (const width of [1280, 768, 390]) await ancho(page, width, 'productos-list');
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole('searchbox', { name: 'Buscar' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Ordenar por' })).toBeFocused();
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.getByRole('combobox', { name: 'Ordenar por' }).selectOption('nombre');
  await page.getByRole('combobox', { name: 'Dirección' }).selectOption('desc');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/sort_by=nombre/);
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 1 de 2');
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 2 de 2');
  await page.goto('/dashboard/productos?search=No%20existe%20E2E');
  await expect(page.getByText('No hay productos para esta búsqueda.')).toBeVisible();

  await page.goto('/dashboard/productos/create');
  await page.getByLabel('Nombre', { exact: true }).fill('Producto visual E2E');
  await page.getByLabel('Sustancia activa').fill('Materia prueba');
  await page.getByLabel('Presentación').selectOption('liquido');
  await page.getByLabel('Uso').fill('Prueba temporal');
  await page.getByLabel('Precio de catálogo (EUR)').fill('13,50');
  await page.getByLabel('Unidad base').selectOption('kg');
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page.getByText('Usa litros para líquidos y kilogramos para sólidos.')).toBeVisible();
  await page.getByLabel('Unidad base').selectOption('l');
  for (const width of [1280, 768, 390]) await ancho(page, width, 'productos-create');
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page).toHaveURL(/\/dashboard\/productos$/);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/dashboard/productos?search=Producto%20paginado%20E2E%2001');
  await page.getByRole('link', { name: 'Editar o clasificar' }).first().click();
  await expect(page.getByRole('heading', { name: 'Unidad base' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Unidad base' }).selectOption('kg');
  await page.getByRole('button', { name: 'Clasificar producto' }).click();
  await expect(page.getByRole('combobox', { name: 'Unidad base' })).toHaveValue('kg');
  await expect(page.getByRole('button', { name: 'Guardar unidad' })).toBeVisible();
  for (const width of [1280, 768, 390]) await ancho(page, width, 'productos-edit');
  await page.getByLabel('Nombre', { exact: true }).fill('Producto clasificado E2E');
  await page.getByRole('button', { name: 'Guardar datos' }).click();
  await expect(page.getByText('Operación guardada.', { exact: true })).toBeVisible();
  await page.getByLabel('Nombre', { exact: true }).fill(`Producto ${'L'.repeat(180)}`);
  await page.getByRole('button', { name: 'Guardar datos' }).click();
  await expect(page.getByText('Operación guardada.', { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/dashboard/productos?search=Producto%20LLLL');
  await ancho(page, 390, 'productos-long');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/dashboard/productos?search=Producto%20visual%20E2E');
  await expect(page.getByText('Producto visual E2E').first()).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar producto' }).first().click();
  await expect(page.getByRole('dialog').getByText('¿Estás seguro de que deseas eliminar el registro')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Eliminar producto' }).first()).toBeFocused();
  await page.getByRole('button', { name: 'Eliminar producto' }).first().click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: 'Eliminar producto' }).first().click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('No hay productos para esta búsqueda.')).toBeVisible();
  await page.goto('/dashboard/productos?search=Producto%20l%C3%ADquido%20sint%C3%A9tico');
  await page.getByRole('button', { name: 'Eliminar producto' }).first().click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Producto líquido sintético').first()).toBeVisible();
});

test('productos: error de consulta y reintento', async ({ page, baseURL }) => {
  await entrar(page);
  await page.context().addCookies([{ name: 'e2e_productos_fault', value: 'query', url: baseURL! }]);
  await page.goto('/dashboard/productos');
  await expect(page.getByText('Comprueba la conexión e inténtalo de nuevo.')).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_productos_fault' });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: 'Productos', level: 1 })).toBeVisible();
  await page.context().addCookies([{ name: 'e2e_productos_fault', value: 'loading', url: baseURL! }]);
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Productos' }).click();
  await expect(page.getByText('Cargando productos…')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Productos', level: 1 })).toBeVisible();
});

test('productos: trabajador lee sin precios ni acciones administrativas', async ({ page }) => {
  await entrar(page, 'user');
  const response = await page.goto('/dashboard/productos?search=Producto%20paginado%20E2E%2002');
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByText('Sin clasificar').first()).toBeVisible();
  expect(await response!.text()).not.toContain('9876.55');
  expect(await page.content()).not.toContain('9876.55');
  await ancho(page, 1280, 'productos-worker');
  await ancho(page, 390, 'productos-worker');
  await expect(page.getByRole('link', { name: 'Añadir producto' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Editar/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Eliminar producto' })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Ordenar por' }).locator('option[value="precio"]')).toHaveCount(0);
  await page.goto('/dashboard/productos/create');
  await expect(page).toHaveURL(/\/nopermitido$/);
  await page.goto('/dashboard/productos/1/edit');
  await expect(page).toHaveURL(/\/nopermitido$/);
});
