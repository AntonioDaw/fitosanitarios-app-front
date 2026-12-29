import { expect, test, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';

const evidence = '../docs/visual-evidence/7.3.5';
const password = process.env.E2E_PASSWORD!;

/** La API oculta la causa del 500. Solo el registro aislado distingue una FK de otro fallo. */
function bajasRestringidas() {
  const project = process.env.E2E_COMPOSE_PROJECT;
  const file = process.env.E2E_COMPOSE_FILE;
  if (!project?.startsWith('fitosanitarios-e2e-') || !file?.endsWith('compose.e2e.yaml')) throw new Error('Falta el entorno E2E aislado.');
  const result = spawnSync('docker', ['compose', '-f', file, '-p', project, 'logs', '--no-color', 'backend'], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error('No se pudo consultar el registro E2E.');
  return (result.stdout + result.stderr).split('\n').filter(line =>
    line.includes('"method":"DELETE"') && line.includes('"route":"api/productos/{id}"') && line.includes('"driver_code":1451'),
  ).length;
}

async function entrar(page: Page, role: 'admin' | 'user' = 'admin') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(role === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

async function ancho(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({
    path: `${evidence}/${name}-${width}.png`,
    fullPage: !(await page.getByRole('dialog').isVisible()),
    style: 'nextjs-portal { display: none !important; }',
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(await page.locator('main, main table :is(th,td,.visual-status), main li, main dialog[open]').evaluateAll(
    nodes => nodes.filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 1).map(n => n.textContent),
  )).toEqual([]);
}

test('productos: lista, orden efectivo y paginación', async ({ page }) => {
  test.setTimeout(90_000);
  await entrar(page);
  await page.goto('/dashboard/productos?search=Producto%20paginado%20E2E');
  await expect(page.getByText('Sin clasificar').first()).toBeVisible();
  const ids = await page.locator('main [id]').evaluateAll(nodes => nodes.map(n => n.id));
  expect(new Set(ids).size).toBe(ids.length);
  await expect(page.getByRole('row').filter({ hasText: 'E2E 02' })).toContainText('9876.55 EUR');
  await expect(page.getByRole('row').filter({ hasText: 'E2E 02' }).getByRole('link', { name: 'Ver inventario' })).toHaveCount(0);
  await expect(page.getByRole('row').filter({ hasText: 'E2E 03' }).getByRole('link', { name: 'Ver inventario' })).toHaveAttribute('href', /\/inventario\/\d+$/);
  for (const width of [1280, 1024, 768, 390]) await ancho(page, width, 'productos-list');
  await page.getByRole('searchbox', { name: 'Buscar' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Ordenar por' })).toBeFocused();
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.getByRole('combobox', { name: 'Ordenar por' }).selectOption('nombre');
  await page.getByRole('combobox', { name: 'Dirección' }).selectOption('desc');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/sort_by=nombre&sort_dir=desc/);
  const nombres = Array.from({ length: 12 }, (_, i) => `Producto paginado E2E ${String(12 - i).padStart(2, '0')}`);
  const tarjetas = page.getByRole('region', { name: 'Listado de productos' }).getByRole('heading');
  await expect(tarjetas).toHaveText(nombres.slice(0, 10));
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 1 de 2');
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 2 de 2');
  await expect(tarjetas).toHaveText(nombres.slice(10));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('combobox', { name: 'Ordenar por' }).selectOption('precio');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page.locator('tbody tr').first()).toContainText('9876.55 EUR');
  await expect(page.locator('tbody tr').nth(1)).toContainText('10.00 EUR');
  await page.goto('/dashboard/productos?search=No%20existe%20E2E');
  await expect(page.getByText('No hay productos para esta búsqueda.')).toBeVisible();
});

test('productos: alta, clasificación, edición y nombre largo', async ({ page }) => {
  test.setTimeout(90_000);
  await entrar(page);
  await page.goto('/dashboard/productos/create');
  await page.getByLabel('Nombre', { exact: true }).fill('Producto visual E2E');
  await page.getByLabel('Sustancia activa').fill('Materia prueba');
  await page.getByLabel('Presentación').selectOption('liquido');
  await page.getByLabel('Uso').fill('Prueba temporal');
  await page.getByLabel('Precio de catálogo (EUR)').fill('13,50');
  await page.getByLabel('Unidad base').selectOption('l');
  for (const width of [1280, 768, 390]) await ancho(page, width, 'productos-create');
  await page.getByLabel('Uso').fill('x'.repeat(256));
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page.getByText('El uso admite hasta 255 caracteres.')).toBeVisible();
  await expect(page.getByLabel('Uso')).toHaveValue('x'.repeat(256));
  await page.getByLabel('Uso').fill('Prueba temporal');
  await page.getByLabel('Unidad base').selectOption('kg');
  await page.getByRole('button', { name: 'Crear producto' }).click();
  await expect(page.getByText('Usa litros para líquidos y kilogramos para sólidos.')).toBeVisible();
  await page.getByLabel('Unidad base').selectOption('l');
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
  const largo = `Producto ${'L'.repeat(180)}`;
  await page.getByLabel('Nombre', { exact: true }).fill(largo);
  await page.getByRole('button', { name: 'Guardar datos' }).click();
  await expect(page.getByRole('heading', { name: `Editar ${largo}` })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/dashboard/productos?search=Producto%20LLLL');
  await expect(page.getByRole('heading', { name: largo })).toBeVisible();
  await ancho(page, 390, 'productos-long');
  await page.goto('/dashboard/productos?search=Producto%20visual%20E2E');
  await expect(page.getByRole('listitem').filter({ hasText: 'Producto visual E2E' })).toContainText('13.50 EUR');
});

test('productos: edición conserva la compatibilidad con la unidad y el uso completo', async ({ page }) => {
  await entrar(page);
  await page.goto('/dashboard/productos?search=Producto%20paginado%20E2E%2004');
  await page.getByRole('link', { name: 'Editar' }).click();
  const guardar = page.getByRole('button', { name: 'Guardar datos' });
  const presentacion = page.getByLabel('Presentación');
  const uso = page.getByLabel('Uso');
  await presentacion.selectOption('liquido');
  await guardar.click();
  await expect(page.getByText(/La presentación no coincide/)).toBeVisible();
  await page.reload();
  await expect(presentacion).toHaveValue('grano');
  await expect(page.getByLabel('Unidad base')).toHaveValue('kg');
  await uso.fill('x'.repeat(256));
  await guardar.click();
  await expect(page.getByText('El uso admite hasta 255 caracteres.')).toBeVisible();
  await expect(uso).toHaveValue('x'.repeat(256));
  await uso.fill('x'.repeat(255));
  await presentacion.selectOption('polvo');
  await guardar.click();
  await expect(page.getByText('Operación guardada.')).toBeVisible();
  await page.reload();
  await expect(uso).toHaveValue('x'.repeat(255));
  await expect(presentacion).toHaveValue('polvo');
});

for (const width of [1280, 390]) {
  test(`productos: cancelar y confirmar una sola baja a ${width} px`, async ({ page }) => {
    await entrar(page);
    await page.setViewportSize({ width, height: 900 });
    const nombre = `Baja E2E ${width}`;
    await page.goto(`/dashboard/productos?search=${encodeURIComponent(nombre)}`);
    const fila = page.getByRole(width === 1280 ? 'row' : 'listitem').filter({ hasText: nombre });
    const abrir = fila.getByRole('button', { name: `Eliminar producto ${nombre}` });
    const dialogo = page.getByRole('dialog', { name: 'Confirmar cambio' });
    const cancelar = dialogo.getByRole('button', { name: 'Cancelar' });
    let envios = 0;
    const espera = Promise.withResolvers<void>();
    await page.route('**/dashboard/productos?*', async route => {
      if (route.request().method() === 'POST' && route.request().headers()['next-action']) {
        envios++;
        await espera.promise;
      }
      await route.continue();
    });
    await abrir.click();
    await expect(dialogo).toHaveAccessibleDescription(`¿Eliminar el producto «${nombre}»?`);
    await expect(cancelar).toBeFocused();
    await ancho(page, width, 'productos-baja');
    await page.keyboard.press('Escape');
    await expect(abrir).toBeFocused();
    await abrir.click();
    await cancelar.click();
    await expect(abrir).toBeFocused();
    expect(envios).toBe(0);
    await abrir.click();
    await page.keyboard.press('Tab');
    await expect(dialogo.getByRole('button', { name: 'Confirmar' })).toBeFocused();
    try {
      await page.keyboard.press('Enter');
      await expect(dialogo.getByRole('button', { name: 'Eliminando…' })).toBeDisabled();
      await expect(cancelar).toBeDisabled();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
      await expect(dialogo).toBeVisible();
    } finally {
      espera.resolve();
    }
    const vacio = page.getByText('No hay productos para esta búsqueda.');
    await expect(vacio).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Productos', level: 1 })).toBeFocused();
    expect(envios).toBe(1);
    await page.reload();
    await expect(vacio).toBeVisible();
  });
}

test('productos: baja restringida conserva la misma ficha y anuncia el error', async ({ page }) => {
  await entrar(page);
  await page.goto('/dashboard/productos?search=Producto%20líquido%20sintético');
  const ficha = page.getByRole('row').filter({ hasText: 'Producto líquido sintético' });
  const editar = ficha.getByRole('link', { name: 'Editar' });
  const ruta = await editar.getAttribute('href');
  expect(ruta).toMatch(/\/productos\/\d+\/edit$/);
  const abrir = ficha.getByRole('button', { name: 'Eliminar producto' });
  await abrir.click();
  const dialogo = page.getByRole('dialog');
  const anteriores = bajasRestringidas();
  await dialogo.getByRole('button', { name: 'Confirmar' }).click();
  await expect(dialogo.getByRole('alert')).toContainText('No se pudo confirmar la eliminación');
  await expect.poll(bajasRestringidas).toBe(anteriores + 1);
  const cerrar = dialogo.getByRole('button', { name: 'Cerrar' });
  await expect(cerrar).toBeFocused();
  await ancho(page, 1280, 'productos-rechazo');
  await cerrar.click();
  await expect(abrir).toBeFocused();
  await page.reload();
  await expect(editar).toHaveAttribute('href', ruta!);
  await expect(ficha).toContainText('Litros (L)');
});

test('productos: respuesta perdida tras eliminar, sin reenvío', async ({ page }) => {
  await entrar(page);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/dashboard/productos?search=Respuesta%20E2E');
  await page.getByRole('button', { name: 'Eliminar producto Respuesta E2E' }).click();
  let envios = 0;
  await page.route('**/dashboard/productos?*', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    envios++;
    await route.fetch();
    await route.abort();
  });
  const dialogo = page.getByRole('dialog');
  await dialogo.getByRole('button', { name: 'Confirmar' }).click();
  await expect(dialogo.getByRole('alert')).toContainText('Comprueba el listado');
  await expect(dialogo.getByRole('button', { name: 'Confirmar' })).toHaveCount(0);
  await dialogo.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByText('No hay productos para esta búsqueda.')).toBeVisible();
  expect(envios).toBe(1);
});

test('productos: mínimo, bloqueo de unidad y retirada del umbral', async ({ page }) => {
  await entrar(page);
  await page.goto('/dashboard/productos?search=Umbral%20E2E');
  await page.getByRole('link', { name: 'Editar' }).click();
  const minimo = page.getByRole('textbox', { name: /Stock mínimo/ });
  const guardar = page.getByRole('button', { name: 'Guardar stock mínimo' });
  const unidad = page.getByRole('combobox', { name: 'Unidad base' });
  await minimo.fill('1,1234567');
  await guardar.click();
  await expect(minimo).toHaveAttribute('aria-invalid', 'true');
  await minimo.fill('1,123456');
  await guardar.click();
  await expect(page.getByText('Operación guardada.')).toBeVisible();
  await page.reload();
  await expect(minimo).toHaveValue('1.123456');
  await unidad.selectOption('l');
  await page.getByRole('button', { name: 'Guardar unidad' }).click();
  await expect(page.getByText(/La unidad está vinculada/)).toBeVisible();
  await expect(page.getByText(/La unidad guardada es kilogramos/)).toBeVisible();
  await page.reload();
  await expect(unidad).toHaveValue('kg');
  await expect(minimo).toHaveValue('1.123456');
  await minimo.clear();
  await guardar.click();
  await expect(page.getByText('Operación guardada.')).toBeVisible();
  await page.reload();
  await expect(minimo).toHaveValue('');
  await minimo.fill('7');
  await unidad.selectOption('l');
  await page.getByRole('button', { name: 'Guardar unidad' }).click();
  await expect(page.getByLabel('Stock mínimo (l)')).toHaveValue('');
  await page.reload();
  await expect(unidad).toHaveValue('l');
});

test('productos: error de consulta y reintento', async ({ page, baseURL }) => {
  await entrar(page);
  await page.context().addCookies([{ name: 'e2e_productos_fault', value: 'query', url: baseURL! }]);
  await page.goto('/dashboard/productos');
  await expect(page.getByText('Comprueba la conexión e inténtalo de nuevo.')).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_productos_fault' });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('region', { name: 'Listado de productos' })).toBeVisible();
  await page.context().addCookies([{ name: 'e2e_productos_fault', value: 'loading', url: baseURL! }]);
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Productos' }).click();
  await expect(page.getByText('Cargando productos…')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Listado de productos' })).toBeVisible();
});

test('productos: trabajador lee sin precios ni acciones administrativas', async ({ page }) => {
  await entrar(page, 'user');
  const response = await page.goto('/dashboard/productos?search=Producto%20paginado%20E2E%2002&sort_by=precio');
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByText('Sin clasificar').first()).toBeVisible();
  expect(await response!.text()).not.toContain('9876.55');
  expect(await page.content()).not.toContain('9876.55');
  await ancho(page, 1280, 'productos-worker');
  await ancho(page, 390, 'productos-worker');
  await expect(page.locator('main a[href*="/edit"], main a[href$="/create"], main dialog, main button[aria-label^="Eliminar"]')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/Precio|EUR/);
  await expect(page.getByRole('combobox', { name: 'Ordenar por' }).locator('option[value="precio"]')).toHaveCount(0);
  await page.goto('/dashboard/productos/create');
  await expect(page).toHaveURL(/\/nopermitido$/);
  await page.goto('/dashboard/productos/1/edit');
  await expect(page).toHaveURL(/\/nopermitido$/);
});
