import { devices, expect, test, type Page } from '@playwright/test';

const password = process.env.E2E_PASSWORD!;

async function entrar(page: Page, rol: 'admin' | 'user') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(rol === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function crearParcela(page: Page, nombre: string, numero: string) {
  await page.goto('/dashboard/parcelas/create');
  await page.locator('input[name="nombre"]').fill(nombre);
  await page.locator('input[name="numero_parcela"]').fill(numero);
  await page.locator('input[name="area"]').fill('1');
  await page.locator('input[name="n_sectores"]').fill('2');
  await page.getByRole('button', { name: 'Guardar Parcela' }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas$/);
  await page.goto(`/dashboard/parcelas?search=${encodeURIComponent(nombre)}`);
  await page.getByRole('link', { name: `Ver ${nombre}` }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas\/\d+\/mostrar$/);
  await expect(page.getByRole('heading', { name: nombre, level: 1 })).toBeVisible();
  return page.url();
}

async function confirmarEstado(page: Page, tipo: 'parcela' | 'sector', accion: 'Desactivar' | 'Reactivar', motivo: string) {
  const dialogo = page.getByRole('dialog', { name: `${accion} ${tipo}` });
  await expect(dialogo).toBeVisible();
  if (accion === 'Desactivar') await expect(dialogo.getByRole('button', { name: 'Confirmar desactivar' })).toBeDisabled();
  if (motivo) await dialogo.getByRole('textbox', { name: /Motivo/ }).fill(motivo);
  await dialogo.getByRole('button', { name: `Confirmar ${accion.toLowerCase()}` }).click();
  await expect(dialogo).toBeHidden();
}

test('perito: plantación múltiple e individual, desplantado, estados y variedad histórica', async ({ page }) => {
  test.setTimeout(150_000);
  await entrar(page, 'admin');
  const detalle = await crearParcela(page, 'Parcela E2E escritorio', '981');
  const sector1 = page.getByRole('listitem').filter({ hasText: 'Sector 1' });
  await sector1.getByRole('button', { name: 'Desactivar' }).click();
  await confirmarEstado(page, 'sector', 'Desactivar', 'Ensayo E2E de sector');
  await expect(sector1).toContainText('No disponible: sector inactivo');
  await sector1.getByRole('button', { name: 'Reactivar' }).click();
  await confirmarEstado(page, 'sector', 'Reactivar', '');
  await expect(sector1).toContainText('Disponible');

  await page.goto('/dashboard/cultivos/plantar');
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await page.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela E2E escritorio (#981)' });
  await page.getByLabel('Seleccionar todos los sectores vacíos disponibles').check();
  await page.getByRole('button', { name: 'Plantar 2 sectores' }).click();
  await expect(page.getByText('Operación confirmada.', { exact: true })).toBeVisible();
  await page.goto(detalle);
  await expect(page.getByText('Variedad actual: Cultivo sintético v2')).toHaveCount(2);

  await sector1.getByRole('button', { name: 'Desplantar' }).click();
  const otraPestana = await page.context().newPage();
  await otraPestana.goto(detalle);
  const otroSector = otraPestana.getByRole('listitem').filter({ hasText: 'Sector 1' });
  await otroSector.getByRole('button', { name: 'Desplantar' }).click();
  await otraPestana.getByRole('dialog', { name: 'Desplantar sector' }).getByRole('button', { name: 'Confirmar desplantar' }).click();
  await expect(otroSector).toContainText('Sin plantar');
  await otraPestana.close();
  const dialogo = page.getByRole('dialog', { name: 'Desplantar sector' });
  await dialogo.getByRole('button', { name: 'Confirmar desplantar' }).click();
  await expect(page.getByText('El sector ya está vacío. Actualiza los datos.')).toBeVisible();
  await expect(sector1).toContainText('Sin plantar');
  await page.goto('/dashboard/cultivos/plantar');
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByLabel('Variedad').selectOption({ label: 'Cultivo sintético v2' });
  await page.getByLabel('Parcela con sectores vacíos disponibles').selectOption({ label: 'Parcela E2E escritorio (#981)' });
  await page.getByLabel('Sector 1', { exact: true }).check();
  await page.getByRole('button', { name: 'Plantar sector', exact: true }).click();
  await expect(page.getByText('Operación confirmada.', { exact: true })).toBeVisible();

  await page.goto(detalle);
  await page.getByRole('button', { name: 'Desactivar' }).first().click();
  await confirmarEstado(page, 'parcela', 'Desactivar', 'Ensayo E2E de parcela');
  await expect(page.getByText('Estado:')).toContainText('Inactiva');
  await expect(sector1).toContainText('No disponible: parcela inactiva');
  await page.goto('/dashboard/parcelas?estado=inactivos&search=Parcela%20E2E%20escritorio');
  await expect(page.getByRole('link', { name: 'Ver Parcela E2E escritorio' })).toBeVisible();
  await page.goto('/dashboard/parcelas?estado=activos&search=Parcela%20E2E%20escritorio');
  await expect(page.getByRole('link', { name: 'Ver Parcela E2E escritorio' })).toHaveCount(0);
  await page.goto(detalle);
  await page.getByRole('button', { name: 'Reactivar' }).first().click();
  await confirmarEstado(page, 'parcela', 'Reactivar', '');
  await expect(page.getByText('Estado:')).toContainText('Activa');

  await page.goto('/dashboard/sectores?estado=todos');
  await expect(page.getByRole('heading', { name: 'Sectores', level: 1 })).toBeVisible();
  await page.getByRole('region', { name: 'Filtros de sectores' }).getByLabel('Estado de sectores').first().selectOption('inactivos');
  await expect(page).toHaveURL(/estado=inactivos/);
  await page.goto('/dashboard/aplicaciones?estado=pendiente');
  await page.getByRole('link', { name: /^Ver #/ }).first().click();
  await expect(page.getByText(/Sector #\d+ · Cultivo sintético v2/).first()).toBeVisible();
});

test.describe('móvil', () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices['Pixel 7'];
  test.use({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });

  test('perito: controles territoriales accesibles en móvil', async ({ page }) => {
    test.setTimeout(100_000);
    await entrar(page, 'admin');
    const detalle = await crearParcela(page, 'Parcela E2E móvil', '982');
    await page.goto('/dashboard/parcelas?estado=todos&search=Parcela%20E2E%20m%C3%B3vil');
    await expect(page.getByRole('link', { name: 'Ver Parcela E2E móvil' })).toBeVisible();
    await page.goto(detalle);
    await page.getByRole('button', { name: 'Desactivar' }).first().click();
    await confirmarEstado(page, 'parcela', 'Desactivar', 'Ensayo móvil');
    await expect(page.getByText('Estado:')).toContainText('Inactiva');
    await page.getByRole('button', { name: 'Reactivar' }).first().click();
    await confirmarEstado(page, 'parcela', 'Reactivar', '');
    await expect(page.getByText('Estado:')).toContainText('Activa');
  });

  test('trabajador: consulta variedad histórica y no accede a mutaciones territoriales', async ({ page }) => {
    await entrar(page, 'user');
    for (const ruta of ['/dashboard/parcelas', '/dashboard/sectores', '/dashboard/cultivos/plantar']) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/nopermitido$/);
    }
    await page.goto('/dashboard/aplicaciones');
    await page.getByRole('link', { name: /^Ver #/ }).first().click();
    await expect(page.getByText(/Sector #\d+ · Cultivo sintético v2/).first()).toBeVisible();
  });
});

test('trabajador de escritorio: inventario multiparcela y permisos conservados', async ({ page }) => {
  await entrar(page, 'user');
  await page.goto('/dashboard/cultivos/plantar');
  await expect(page).toHaveURL(/\/nopermitido$/);
  await page.goto('/dashboard/aplicaciones?estado=pendiente');
  await page.getByRole('link', { name: /^Ver #/ }).first().click();
  await expect(page.getByRole('heading', { name: /Aplicación #/ })).toBeVisible();
  await expect(page.getByText('Parcela #1 · cobertura completa')).toBeVisible();
  await expect(page.getByText('Parcela #2 · cobertura parcial')).toBeVisible();
});
