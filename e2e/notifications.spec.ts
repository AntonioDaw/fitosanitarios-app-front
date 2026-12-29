import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';

function isolatedDocker(...args: string[]) {
  const project = process.env.E2E_COMPOSE_PROJECT;
  const file = process.env.E2E_COMPOSE_FILE;
  if (!project?.startsWith('fitosanitarios-e2e-') || !file?.endsWith('compose.e2e.yaml')) throw new Error('Falta el entorno E2E aislado.');
  execFileSync('docker', ['compose', '-f', file, '-p', project, ...args], { stdio: 'ignore' });
}

async function signIn(page: Page, role: 'admin' | 'user') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(role === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(process.env.E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

test('buzón administrativo: gravedad, lectura, paginación, contador y tamaños', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 1024 });
  await signIn(page, 'admin');
  await page.goto('/dashboard/inventario/notificaciones');
  const main = page.getByRole('main').first();
  await expect(main.getByRole('heading', { name: /Notificaciones/ })).toBeVisible();
  await expect(main.getByRole('article')).toHaveCount(10);
  await expect(main.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 1 de 2 · 11 resultados');
  await expect(main.getByText('Prioritaria', { exact: true }).first()).toBeVisible();
  await expect(main.getByText('Aviso', { exact: true }).first()).toBeVisible();
  const unread = main.getByRole('article').filter({ hasText: 'Sin leer' });
  await expect(unread.first().getByRole('link', { name: /Consultar incidencia/ })).toHaveAttribute('href', /incidencia-\d+$/);
  await expect(unread.first().getByRole('link', { name: 'Consultar producto' })).toHaveAttribute('href', /\/dashboard\/inventario\/\d+$/);
  await expect(main.getByText(/notificaciones pendientes/)).toContainText('10 notificaciones pendientes');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('notifications-1280.png'), fullPage: true });

  await page.setViewportSize({ width: 768, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 390, height: 920 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('notifications-390.png'), fullPage: true });
  await page.keyboard.press('Tab');
  const focus = await page.locator(':focus-visible').first().evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(Number.parseFloat(focus)).toBeGreaterThanOrEqual(3);

  await main.getByRole('link', { name: 'Siguiente' }).click();
  await expect(main.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 2 de 2');
  await expect(main.getByRole('article')).toHaveCount(1);
  await main.getByRole('link', { name: 'Anterior' }).click();
  const firstUnread = main.getByRole('article').filter({ hasText: 'Sin leer' }).first();
  await firstUnread.getByRole('button', { name: 'Marcar como leída' }).click();
  await expect(main.getByText(/notificaciones pendientes/)).toContainText('9 notificaciones pendientes');
  await main.getByRole('button', { name: 'Marcar todas como leídas' }).click();
  await expect(main.getByText(/notificaciones pendientes/)).toContainText('0');
  await expect(page.getByRole('link', { name: /Notificaciones de inventario, 0 sin leer/ })).toBeVisible();
  await expect(main.getByRole('article').filter({ hasText: 'Sin leer' })).toHaveCount(0);
});

test('trabajador no accede al buzón', async ({ page }) => {
  await signIn(page, 'user');
  await page.goto('/dashboard/inventario/notificaciones');
  await expect(page).toHaveURL(/\/nopermitido$/);
});

test('vacío, errores de consulta y mutación, y recuperación aislada', async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, 'admin');
  await page.goto('/dashboard/inventario/notificaciones');
  isolatedDocker('exec', '-T', 'backend', 'php', '-r',
    'require "/app/vendor/autoload.php"; $app = require "/app/bootstrap/app.php"; $app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap(); Illuminate\\Support\\Facades\\DB::table("notifications")->update(["read_at" => now()]); $id = Illuminate\\Support\\Facades\\DB::table("notifications")->orderByDesc("created_at")->value("id"); Illuminate\\Support\\Facades\\DB::table("notifications")->where("id", $id)->update(["read_at" => null]);');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Marcar como leída' }).first()).toBeVisible();
  isolatedDocker('stop', 'backend');
  try {
    await page.getByRole('button', { name: 'Marcar como leída' }).first().click();
    await expect(page.locator('body')).toContainText('No se pudo confirmar la lectura', { timeout: 20_000 });
  } finally {
    isolatedDocker('up', '-d', '--wait', 'backend');
  }
  await signIn(page, 'admin');
  await page.context().addCookies([{ name: 'e2e_notifications_fault', value: 'query', url: process.env.E2E_BASE_URL! }]);
  await page.goto('/dashboard/inventario/notificaciones');
  await expect(page.getByRole('heading', { name: 'No se pudieron cargar las notificaciones' })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_notifications_fault' });
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('heading', { name: /Notificaciones/ })).toBeVisible();
  await page.context().addCookies([{ name: 'e2e_notifications_fault', value: 'count', url: process.env.E2E_BASE_URL! }]);
  await page.reload();
  await expect(page.getByText('Contador de pendientes no disponible.').filter({ visible: true })).toBeVisible();
  await page.context().clearCookies({ name: 'e2e_notifications_fault' });
  await page.reload();
  await page.getByRole('button', { name: 'Marcar como leída' }).first().click();
  await expect(page.getByRole('article').filter({ hasText: 'Sin leer' })).toHaveCount(0);
  isolatedDocker('exec', '-T', 'backend', 'php', '-r',
    'require "/app/vendor/autoload.php"; $app = require "/app/bootstrap/app.php"; $app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap(); Illuminate\\Support\\Facades\\DB::table("notifications")->delete();');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No hay notificaciones' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('0 resultados');
});
