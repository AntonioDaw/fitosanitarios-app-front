import { expect, test, type Page } from '@playwright/test';

const cultivos = '/dashboard/cultivos';
const tratamientos = '/dashboard/tratamientos';
const nombre = 'Variedad de ensayo';
const renombrada = 'Variedad renombrada';
const tipoInicial = 'Fresas';

function boton(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

async function entrar(page: Page) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill('admin-inventario@example.test');
  await page.getByLabel('Contraseña').fill(process.env.E2E_PASSWORD!);
  await boton(page, 'Iniciar sesión').click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

async function crear(page: Page, variedad: string) {
  await page.goto(cultivos + '/create');
  await page.getByLabel('Nombre del cultivo').fill(variedad);
  await page.getByLabel('Tipo de cultivo').selectOption({ label: tipoInicial });
  await boton(page, 'Crear Cultivo').click();
  await expect(page).toHaveURL(/\/dashboard\/cultivos$/);
}

async function buscar(page: Page, variedad: string) {
  await page.goto(cultivos + '?search=' + encodeURIComponent(variedad));
  const editar = page.getByRole('link', { name: 'Editar ' + variedad, exact: true });
  await expect(editar).toBeVisible();
  return editar;
}

async function captura(page: Page, archivo: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath(archivo), style: 'nextjs-portal { display: none !important; }' });
}

test('vínculos: conflicto de edición y baja antes y después de finalizar, renombrado permitido', async ({ page }) => {
  test.setTimeout(120_000);
  await entrar(page);
  await crear(page, nombre);
  await page.goto(tratamientos + '/nuevo');
  await page.getByLabel('Nombre o descripción').fill('Tratamiento con variedad sin plantar');
  await page.getByLabel('Tipo de cultivo').selectOption({ label: tipoInicial });
  await page.getByRole('checkbox', { name: nombre }).check();
  await page.getByRole('searchbox').fill('líquido sintético');
  await boton(page, 'Buscar productos').click();
  await boton(page, 'Añadir Producto líquido sintético').click();
  await page.getByRole('textbox', { name: /líquido sintético · dosis/ }).fill('0,123456');
  await boton(page, 'Crear y activar tratamiento').click();
  await expect(page).toHaveURL(/\/dashboard\/tratamientos\/\d+$/);
  const detalle = page.url();

  for (const width of [1280, 390]) {
    const actual = width === 1280 ? nombre : renombrada;
    await page.setViewportSize({ width, height: 900 });
    await (await buscar(page, actual)).click();
    const tipo = page.getByLabel('Tipo de cultivo');
    const campo = page.getByLabel('Nombre del cultivo');
    await campo.fill('Cambio combinado');
    const [nuevo] = await tipo.selectOption({ label: 'Moras' });
    await boton(page, 'Actualizar Cultivo').click();
    await expect(tipo).toHaveAttribute('aria-invalid', 'true');
    await expect(tipo).toBeFocused();
    await expect(tipo).toHaveValue(nuevo);
    await expect(campo).toHaveValue('Cambio combinado');
    await expect(page.getByText(/No se puede cambiar el tipo de una variedad vinculada/)).toBeVisible();
    await expect(page.getByText('No se ha guardado ningún cambio.')).toBeVisible();
    await captura(page, `tipo-${width}.png`);
    await page.reload();
    await expect(campo).toHaveValue(actual);
    await expect(tipo.locator('option:checked')).toHaveText(tipoInicial);
    await buscar(page, actual);
    const eliminar = boton(page, 'Eliminar cultivo');
    await eliminar.click();
    await boton(page, 'Confirmar').click();
    const dialogo = page.getByRole('dialog', { name: 'Variedad conservada' });
    await expect(dialogo.getByRole('alert')).toContainText('vinculada a un tratamiento');
    await expect(boton(page, 'Cerrar')).toBeFocused();
    await captura(page, `baja-${width}.png`);
    await page.keyboard.press('Escape');
    await expect(eliminar).toBeFocused();
    if (width === 1280) {
      await (await buscar(page, nombre)).click();
      await campo.fill(renombrada);
      await boton(page, 'Actualizar Cultivo').click();
      await expect(page).toHaveURL(/\/dashboard\/cultivos$/);
    }
    await page.goto(detalle);
    const cabecera = page.getByRole('main').locator('header');
    await expect(cabecera).toContainText(renombrada);
    await expect(page.getByRole('region', { name: /versión 1/ })).toContainText('0.123456 ml/L');
    if (width === 1280) {
      await boton(page, 'Finalizar tratamiento').click();
      await boton(page, 'Confirmar finalización').click();
    }
    await expect(cabecera.getByText(/Fin de vigencia/)).toBeVisible();
  }
});

test('vínculos: una variedad libre admite cambio de tipo y baja', async ({ page }) => {
  test.setTimeout(60_000);
  await entrar(page);
  const libre = 'Variedad sin referencias';
  await crear(page, libre);
  await (await buscar(page, libre)).click();
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Moras' });
  await boton(page, 'Actualizar Cultivo').click();
  await expect(page).toHaveURL(/\/dashboard\/cultivos$/);
  await buscar(page, libre);
  await expect(page.getByRole('row').filter({ hasText: libre })).toContainText('Moras');
  await boton(page, 'Eliminar cultivo').click();
  await boton(page, 'Confirmar').click();
  await expect(page.getByText('No hay cultivos para esta búsqueda.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('No hay cultivos para esta búsqueda.')).toBeVisible();
});

test('vínculos: una variedad plantada explica las dos restricciones sin ofrecer otra baja', async ({ page }) => {
  await entrar(page);
  await page.goto(cultivos + '?search=Cultivo%20sint%C3%A9tico%20v2');
  await expect(page.getByRole('row').filter({ hasText: 'Cultivo sintético v2' })).toContainText('Plantado');
  await expect(page.getByRole('link', { name: 'Editar Cultivo sintético v2' })).toHaveCount(0);
  await boton(page, 'Eliminar cultivo').click();
  await boton(page, 'Confirmar').click();
  const dialogo = page.getByRole('dialog', { name: 'Variedad conservada' });
  await expect(dialogo.getByRole('alert')).toContainText('La variedad está plantada y vinculada a un tratamiento');
  await expect(dialogo.getByRole('button')).toHaveCount(1);
  await boton(page, 'Cerrar').click();
  await expect(boton(page, 'Eliminar cultivo')).toBeFocused();
});
