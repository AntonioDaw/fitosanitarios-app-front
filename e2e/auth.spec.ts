import { expect, test, type Page } from '@playwright/test';

const accounts = {
  admin: 'admin-inventario@example.test',
  worker: 'campo-inventario@example.test',
} as const;

async function signIn(page: Page, email: string, password = process.env.E2E_PASSWORD!) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
}

for (const [role, email] of Object.entries(accounts)) {
  test(`inicio y cierre de sesión: ${role}`, async ({ page }) => {
    await signIn(page, email);
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: 'Cultivos y sectores' })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });
}

test('rechaza credenciales incorrectas', async ({ page }) => {
  await signIn(page, accounts.admin, `${process.env.E2E_PASSWORD!}-incorrecta`);
  await expect(page.getByText('Credenciales inválidas')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
});

test('protege rutas privadas sin sesión', async ({ page }) => {
  for (const route of ['/dashboard', '/dashboard/usuarios']) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test('deniega la sección administrativa al trabajador', async ({ page }) => {
  await signIn(page, accounts.worker);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/dashboard/usuarios');
  await expect(page).toHaveURL(/\/nopermitido$/);
  await expect(page.getByRole('heading', { name: '403 - No autorizado' })).toBeVisible();
});
