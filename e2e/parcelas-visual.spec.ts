import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidence = resolve(process.cwd(), '../docs/visual-evidence/7.3.2');

async function entrar(page: Page, rol: 'admin' | 'user') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(rol === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(process.env.E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

async function sinDesbordamiento(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

async function captura(page: Page, nombre: string) {
  mkdirSync(evidence, { recursive: true });
  await page.screenshot({ path: resolve(evidence, nombre), fullPage: true });
}

test('parcelas: las cuatro pantallas y sus variantes conservan lectura y foco', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 1024 });
  await entrar(page, 'admin');
  await page.goto('/dashboard/parcelas');
  await expect(page.getByRole('heading', { name: 'Parcelas', level: 2 })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  await sinDesbordamiento(page);
  await captura(page, 'parcelas-list-1280.png');
  await page.setViewportSize({ width: 768, height: 900 });
  await sinDesbordamiento(page);
  await captura(page, 'parcelas-list-768.png');
  await page.setViewportSize({ width: 390, height: 920 });
  await expect(page.getByRole('table')).toBeHidden();
  await expect(page.getByRole('link', { name: 'Editar Parcela sintética A' })).toBeVisible();
  await sinDesbordamiento(page);
  await captura(page, 'parcelas-list-390.png');

  await page.getByRole('searchbox', { name: 'Buscar parcela' }).fill('Parcela sintética A');
  await expect(page).toHaveURL(/search=Parcela/, { timeout: 15_000 });
  await page.getByRole('link', { name: 'Ver Parcela sintética A' }).click();
  await expect(page.getByRole('heading', { name: 'Parcela sintética A', level: 1 })).toBeVisible();
  await expect(page.getByText('Superficie:')).toBeVisible();
  await expect(page.getByText('Variedad actual: Cultivo sintético v2')).toHaveCount(2);
  await captura(page, 'parcela-detail-390.png');
  await page.setViewportSize({ width: 768, height: 900 });
  await sinDesbordamiento(page);
  await captura(page, 'parcela-detail-768.png');
  await page.setViewportSize({ width: 1280, height: 1024 });
  await sinDesbordamiento(page);
  await captura(page, 'parcela-detail-1280.png');

  await page.goto('/dashboard/parcelas/create');
  await expect(page.getByRole('heading', { name: 'Nueva parcela' })).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Número de sectores' })).toBeVisible();
  await captura(page, 'parcela-create-1280.png');
  await page.setViewportSize({ width: 768, height: 900 });
  await sinDesbordamiento(page);
  await captura(page, 'parcela-create-768.png');
  await page.setViewportSize({ width: 390, height: 920 });
  await sinDesbordamiento(page);
  await captura(page, 'parcela-create-390.png');
  await page.goto('/dashboard/parcelas?search=Parcela%20sint%C3%A9tica%20A');
  await page.getByRole('link', { name: 'Editar Parcela sintética A' }).click();
  await expect(page.getByRole('heading', { name: /Editar parcela/ })).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Número de sectores' })).toHaveCount(0);
  await captura(page, 'parcela-edit-390.png');
  await page.setViewportSize({ width: 768, height: 900 });
  await sinDesbordamiento(page);
  await captura(page, 'parcela-edit-768.png');
  await page.setViewportSize({ width: 1280, height: 1024 });
  await sinDesbordamiento(page);
  await captura(page, 'parcela-edit-1280.png');

  await page.keyboard.press('Tab');
  const focusWidth = await page.locator(':focus-visible').first().evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(Number.parseFloat(focusWidth)).toBeGreaterThanOrEqual(3);
  await page.setViewportSize({ width: 390, height: 920 });
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  await sinDesbordamiento(page);
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.goto('/dashboard/parcelas?search=Parcela%20sint%C3%A9tica%20A');
  await page.getByRole('heading', { name: 'Parcela sintética A', level: 2 }).evaluate((heading) => {
    heading.textContent = 'Parcela de nombre extraordinariamente largo para comprobar el ajuste en móvil y evitar desbordamiento horizontal';
  });
  await sinDesbordamiento(page);
});

test('parcelas: alta, validación, edición, filtros, paginación, conflicto y trazabilidad', async ({ page }) => {
  test.setTimeout(180_000);
  await entrar(page, 'admin');
  await page.goto('/dashboard/parcelas');
  await expect(page.getByRole('navigation', { name: 'Páginas de parcelas' })).toContainText('Página 1 de 2');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('navigation', { name: 'Páginas de parcelas' })).toContainText('Página 2 de 2');
  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(page).not.toHaveURL(/page=2/);
  await page.getByRole('searchbox', { name: 'Buscar parcela' }).fill('Sin coincidencia E2E');
  await expect(page.getByText('No hay parcelas para esta búsqueda y estado.').filter({ visible: true })).toBeVisible();

  await page.goto('/dashboard/parcelas/create');
  await page.locator('input[name="nombre"]:visible').fill('Parcela visual E2E');
  await page.locator('input[name="numero_parcela"]:visible').fill('901');
  await page.locator('input[name="area"]:visible').fill('2.5');
  await page.locator('input[name="n_sectores"]:visible').fill('2');
  await page.getByRole('button', { name: 'Guardar Parcela' }).click();
  await expect(page.getByText('El número de parcela debe ser único.')).toBeVisible();
  await expect(page.locator('input[name="numero_parcela"]:visible')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('input[name="nombre"]:visible')).toHaveValue('Parcela visual E2E');
  await page.locator('input[name="numero_parcela"]:visible').fill('977');
  await page.getByRole('button', { name: 'Guardar Parcela' }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas$/);
  await page.getByRole('searchbox', { name: 'Buscar parcela' }).fill('Parcela visual E2E');
  await expect(page.getByRole('link', { name: 'Ver Parcela visual E2E' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver Parcela visual E2E' }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas\/\d+\/mostrar$/);
  const detalle = page.url();
  await expect(page.getByText('Superficie:')).toContainText('2.5');
  await page.getByRole('link', { name: 'Editar Parcela visual E2E' }).click();
  await page.locator('input[name="nombre"]:visible').fill('Parcela visual E2E editada');
  await page.locator('input[name="area"]:visible').fill('3.75');
  await page.getByRole('button', { name: 'Guardar Parcela' }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas\/\d+\/mostrar$/);
  await expect(page.getByText('Superficie:')).toContainText('3.75');

  const trigger = page.getByRole('button', { name: 'Desactivar' }).first();
  await trigger.click();
  const dialogo = page.getByRole('dialog', { name: 'Desactivar parcela' });
  await expect(dialogo.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(dialogo.getByRole('button', { name: 'Confirmar desactivar' })).toBeDisabled();

  const otra = await page.context().newPage();
  await otra.goto(detalle);
  await otra.getByRole('button', { name: 'Desactivar' }).first().click();
  await otra.getByRole('dialog', { name: 'Desactivar parcela' }).getByRole('textbox', { name: /Motivo/ }).fill('Cambio aislado E2E');
  await otra.getByRole('button', { name: 'Confirmar desactivar' }).click();
  await expect(otra.getByText('Estado:')).toContainText('Inactiva');
  await otra.close();

  await dialogo.getByRole('textbox', { name: /Motivo/ }).fill('Intento obsoleto E2E');
  await dialogo.getByRole('button', { name: 'Confirmar desactivar' }).click();
  await expect(page.getByText('El estado cambió. Actualiza los datos antes de repetir la operación.')).toBeVisible();
  await expect(page.getByText('Estado:')).toContainText('Inactiva');
  await expect(page.getByText(/Último cambio: Desactivación · Cambio aislado E2E/)).toBeVisible();
  await page.goto('/dashboard/parcelas?estado=inactivos&search=Parcela%20visual%20E2E%20editada');
  await expect(page.getByRole('link', { name: 'Ver Parcela visual E2E editada' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Estado de parcelas' }).selectOption('activos');
  await expect(page.getByRole('link', { name: 'Ver Parcela visual E2E editada' })).toHaveCount(0);
  await expect(page).not.toHaveURL(/estado=inactivos/);
  await page.getByRole('combobox', { name: 'Estado de parcelas' }).selectOption('todos');
  await expect(page.getByRole('link', { name: 'Ver Parcela visual E2E editada' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver Parcela visual E2E editada' }).click();
  await expect(page).toHaveURL(/\/dashboard\/parcelas\/\d+\/mostrar$/);
  await expect(page.getByRole('heading', { name: 'Parcela visual E2E editada', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Reactivar' }).first().click();
  await page.getByRole('dialog', { name: 'Reactivar parcela' }).getByRole('button', { name: 'Confirmar reactivar' }).click();
  await expect(page.getByText('Estado:')).toContainText('Activa');
  await expect(page.getByText(/Último cambio: Reactivación/)).toBeVisible();
});

test('trabajador: las cuatro rutas de parcelas deniegan el acceso', async ({ page }) => {
  await entrar(page, 'user');
  for (const route of ['/dashboard/parcelas', '/dashboard/parcelas/create', '/dashboard/parcelas/1/mostrar', '/dashboard/parcelas/1/edit']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/nopermitido$/);
  }
});

test('parcelas: error de consulta y recuperación en el proyecto aislado', async ({ page }) => {
  await entrar(page, 'admin');
  await page.context().addCookies([{ name: 'e2e_parcelas_fault', value: 'query', url: process.env.E2E_BASE_URL! }]);
  await page.goto('/dashboard/parcelas');
  await expect(page.getByRole('heading', { name: 'No se pudieron cargar las parcelas' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_parcelas_fault' });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: 'Parcelas', level: 2 })).toBeVisible();
});

test('parcelas: carga visible durante navegación', async ({ page }) => {
  await entrar(page, 'admin');
  await page.context().addCookies([{ name: 'e2e_parcelas_fault', value: 'loading', url: process.env.E2E_BASE_URL! }]);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Parcelas' }).click();
  await expect(page.getByRole('status', { name: 'Cargando parcelas' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_parcelas_fault' });
  await expect(page.getByRole('heading', { name: 'Parcelas', level: 2 })).toBeVisible();
});
