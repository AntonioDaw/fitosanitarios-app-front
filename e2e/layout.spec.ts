import { expect, test, type Page } from '@playwright/test';

const accounts = {
  admin: 'admin-inventario@example.test',
  user: 'campo-inventario@example.test',
} as const;

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Contraseña').fill(process.env.E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
  await expect(page.getByRole('table').first()).toBeVisible();
}

async function expectNoViewportOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const [red, green, blue] = color.match(/\d+/g)!.slice(0, 3).map((value) => {
      const channel = Number(value) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return red * 0.2126 + green * 0.7152 + blue * 0.0722;
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

for (const [role, email] of Object.entries(accounts)) {
  test(`marco de ${role} en escritorio`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 1024 });
    await signIn(page, email);

    const navigation = page.getByRole('navigation', { name: 'Navegación principal' });
    await expect(navigation).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Inicio', level: 2 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeHidden();
    await expect(navigation.getByRole('link', { name: 'Sectores' })).toHaveCount(role === 'admin' ? 1 : 0);
    await expect(page.getByRole('link', { name: /Notificaciones de inventario/ })).toHaveCount(role === 'admin' ? 1 : 0);
    await expectNoViewportOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`${role}-desktop.png`) });

    const destination = role === 'admin' ? 'Parcelas' : 'Inventario';
    await navigation.getByRole('link', { name: destination }).click();
    await expect(navigation.getByRole('link', { name: destination })).toHaveAttribute('aria-current', 'page');
    if (role === 'admin') {
      await page.goto('/dashboard/cultivos/plantar');
      await expect(navigation.getByRole('link', { name: 'Plantar' })).toHaveAttribute('aria-current', 'page');
      await page.getByRole('link', { name: /Notificaciones de inventario/ }).click();
      await expect(page).toHaveURL(/\/dashboard\/inventario\/notificaciones$/);
      await expect(navigation.getByRole('link', { name: 'Inventario' })).toHaveAttribute('aria-current', 'page');
    }
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test(`marco de ${role} en móvil`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 920 });
    await signIn(page, email);

    const trigger = page.getByRole('button', { name: 'Abrir menú' });
    const dialog = page.getByRole('dialog', { name: 'Menú principal' });
    await expect(trigger).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Inicio', level: 2 })).toBeVisible();
    await expect(page.getByRole('link', { name: /Notificaciones de inventario/ })).toHaveCount(role === 'admin' ? 1 : 0);
    await expectNoViewportOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`${role}-mobile-closed.png`) });
    if (role === 'admin') {
      await page.getByRole('link', { name: /Notificaciones de inventario/ }).click();
      await expect(page).toHaveURL(/\/dashboard\/inventario\/notificaciones$/);
      await page.goto('/dashboard');
      await expect(page.getByRole('table').first()).toBeVisible();
    }

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cerrar menú' })).toBeFocused();
    await expect(dialog.getByRole('navigation').getByRole('link')).toHaveCount(role === 'admin' ? 10 : 4);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await expectNoViewportOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`${role}-mobile-open.png`) });
    if (role === 'admin') {
      await page.setViewportSize({ width: 390, height: 480 });
      const scrollArea = dialog.locator('.overflow-y-auto');
      expect(await scrollArea.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
      await scrollArea.evaluate((element) => { element.scrollTop = element.scrollHeight; });
      expect(await scrollArea.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await page.setViewportSize({ width: 390, height: 920 });
    }

    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: 'Cerrar sesión' })).toBeFocused();
    const focusStyle = await dialog.getByRole('button', { name: 'Cerrar sesión' }).evaluate((button) => {
      const style = getComputedStyle(button);
      return { color: style.outlineColor, width: style.outlineWidth };
    });
    expect(focusStyle.width).toBe('3px');
    expect(contrastRatio(focusStyle.color, 'rgb(17, 82, 49)')).toBeGreaterThanOrEqual(3);
    if (role === 'admin') await page.screenshot({ path: testInfo.outputPath('admin-mobile-focus.png') });
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Cerrar menú' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');

    await trigger.click();
    await page.mouse.click(350, 200);
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    await dialog.getByRole('link', { name: 'Inventario' }).click();
    await expect(page).toHaveURL(/\/dashboard\/inventario$/);
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inventario', level: 2 })).toBeFocused();

    await trigger.click();
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(dialog).toBeVisible();
    await expectNoViewportOverflow(page);
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inventario', level: 2 })).toBeFocused();
    await page.setViewportSize({ width: 390, height: 920 });
    await trigger.click();
    await dialog.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
}
