import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidence = resolve(process.cwd(), '../docs/visual-evidence/7.3.3');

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

test('sectores: estado, parcela, plantación y presentación adaptable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1024 });
  await entrar(page, 'admin');
  await page.goto('/dashboard/sectores');
  await expect(page.getByRole('heading', { name: 'Sectores', level: 2 })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first()).toContainText('Cultivo sintético v2');
  await expect(page.getByRole('navigation', { name: 'Páginas de sectores' })).toContainText('Página 1 de 2');
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 920 });
    await sinDesbordamiento(page);
    mkdirSync(evidence, { recursive: true });
    await page.screenshot({ path: resolve(evidence, `sectores-list-${width}.png`), fullPage: true });
  }
  await page.getByRole('navigation', { name: 'Páginas de sectores' }).getByRole('button', { name: 'Siguiente' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('navigation', { name: 'Páginas de sectores' })).toContainText('Página 2 de 2');
  await page.getByRole('combobox', { name: 'Estado de sectores' }).selectOption('inactivos');
  await expect(page.getByRole('status').filter({ hasText: 'No hay sectores en este estado' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Estado de sectores' }).selectOption('todos');
  await expect(page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Volver a parcelas' }).focus();
  await page.keyboard.press('Tab');
  expect(await page.getByRole('combobox', { name: 'Estado de sectores' }).evaluate((element) => Number.parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(3);
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  await sinDesbordamiento(page);
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first().getByRole('link', { name: 'Parcela sintética A' }).evaluate((link) => { link.textContent = 'Parcela de nombre extraordinariamente largo para comprobar ajuste sin desbordamiento'; });
  await sinDesbordamiento(page);
});

test('sectores: confirmar, 409, reactivar y desplantar en MySQL temporal', async ({ page }) => {
  await entrar(page, 'admin');
  await page.goto('/dashboard/sectores');
  const tarjeta = page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first();
  const desactivar = tarjeta.getByRole('button', { name: 'Desactivar' });
  await desactivar.click();
  const dialogo = page.getByRole('dialog', { name: 'Desactivar sector' });
  await expect(dialogo.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await expect(dialogo.getByRole('button', { name: 'Confirmar desactivar' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(desactivar).toBeFocused();
  await desactivar.click();
  const otra = await page.context().newPage();
  await otra.goto('/dashboard/sectores');
  await otra.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first().getByRole('button', { name: 'Desactivar' }).click();
  await otra.getByRole('dialog', { name: 'Desactivar sector' }).getByRole('textbox', { name: /Motivo/ }).fill('Cambio aislado E2E');
  await otra.getByRole('button', { name: 'Confirmar desactivar' }).click();
  await expect(otra.getByRole('listitem').filter({ hasText: 'Parcela sintética A' })).toHaveCount(1);
  await otra.close();
  await dialogo.getByRole('textbox', { name: /Motivo/ }).fill('Estado obsoleto E2E');
  await dialogo.getByRole('button', { name: 'Confirmar desactivar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'El estado cambió' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Estado de sectores' }).selectOption('inactivos');
  const inactiva = page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first();
  await expect(inactiva).toContainText('Cambio aislado E2E');
  await expect(inactiva).toContainText('No disponible: sector inactivo');
  await expect(inactiva.getByRole('button', { name: 'Desplantar' })).toHaveCount(0);
  await page.getByRole('listitem').first().getByRole('button', { name: 'Reactivar' }).click();
  await page.getByRole('dialog', { name: 'Reactivar sector' }).getByRole('button', { name: 'Confirmar reactivar' }).click();
  await page.getByRole('combobox', { name: 'Estado de sectores' }).selectOption('activos');
  const plantada = page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).first();
  await expect(plantada.getByRole('button', { name: 'Desplantar' })).toBeVisible();
  await plantada.getByRole('button', { name: 'Desplantar' }).click();
  await expect(page.getByRole('dialog', { name: 'Desplantar sector' })).toContainText('aplicaciones registradas conservarán');
  await page.getByRole('dialog', { name: 'Desplantar sector' }).getByRole('button', { name: 'Confirmar desplantar' }).click();
  await expect(plantada).toContainText('Sin plantar');
  await expect(plantada.getByRole('button', { name: 'Desplantar' })).toHaveCount(0);
});

test('sectores: trabajador denegado', async ({ page }) => {
  await entrar(page, 'user');
  await page.goto('/dashboard/sectores');
  await expect(page).toHaveURL(/\/nopermitido$/);
});

test('sectores: resultado incierto solicita consultar el estado', async ({ page }) => {
  await entrar(page, 'admin');
  await page.goto('/dashboard/sectores');
  await page.route('**/dashboard/sectores', async (route) => {
    if (route.request().method() === 'POST') await route.abort('failed');
    else await route.continue();
  });
  await page.getByRole('listitem').filter({ hasText: 'Parcela sintética A' }).filter({ has: page.getByRole('button', { name: 'Desplantar' }) }).first().getByRole('button', { name: 'Desplantar' }).click();
  await page.getByRole('dialog', { name: 'Desplantar sector' }).getByRole('button', { name: 'Confirmar desplantar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'No se recibió confirmación' }).first()).toBeVisible();
  await page.unroute('**/dashboard/sectores');
});

test('sectores: error recuperable y carga', async ({ page }) => {
  await entrar(page, 'admin');
  await page.context().addCookies([{ name: 'e2e_sectores_fault', value: 'query', url: process.env.E2E_BASE_URL! }]);
  await page.goto('/dashboard/sectores');
  await expect(page.getByRole('heading', { name: 'No se pudieron cargar los sectores' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_sectores_fault' });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: 'Sectores', level: 2 })).toBeVisible();
  await page.context().addCookies([{ name: 'e2e_sectores_fault', value: 'loading', url: process.env.E2E_BASE_URL! }]);
  await page.goto('/dashboard/parcelas');
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Sectores' }).click();
  await expect(page.getByRole('status', { name: 'Cargando sectores' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_sectores_fault' });
});

test('sectores: una parcela inactiva impide desplantar', async ({ page }) => {
  await entrar(page, 'admin');
  await page.goto('/dashboard/parcelas/2/mostrar');
  await page.getByRole('button', { name: 'Desactivar' }).first().click();
  await page.getByRole('dialog', { name: 'Desactivar parcela' }).getByRole('textbox', { name: /Motivo/ }).fill('Restricción territorial E2E');
  await page.getByRole('dialog', { name: 'Desactivar parcela' }).getByRole('button', { name: 'Confirmar desactivar' }).click();
  await expect(page.getByText('Estado:')).toContainText('Inactiva');
  await expect(page.getByRole('region', { name: /Sectores/ })).toContainText('No disponible: parcela inactiva');
  await expect(page.getByRole('button', { name: 'Desplantar' })).toHaveCount(0);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 920 });
    await sinDesbordamiento(page);
    await page.screenshot({ path: resolve(evidence, `parcela-sectores-inactiva-${width}.png`), fullPage: true });
  }
  await page.goto('/dashboard/sectores?estado=inactivos');
  const tarjeta = page.getByRole('listitem').filter({ hasText: 'Parcela sintética B' }).first();
  await expect(tarjeta).toContainText('No disponible: parcela inactiva');
  await expect(tarjeta.getByRole('button', { name: 'Desplantar' })).toHaveCount(0);
});
