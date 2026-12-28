import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, role: 'admin' | 'user') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(role === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(process.env.E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Cultivos y sectores' })).toBeVisible({ timeout: 20_000 });
}

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

for (const role of ['admin', 'user'] as const) {
  test(`dashboard ${role}: datos, escritorio y móvil`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 1024 });
    await signIn(page, role);

    const main = page.getByRole('main').first();
    await expect(main.getByText('Se muestran hasta diez tipos de cultivo con todas sus parcelas y sectores.')).toBeVisible();
    const summary = main.getByRole('region', { name: 'Resumen de inventario y aplicaciones' });
    await expect(summary).toHaveCount(role === 'admin' ? 1 : 0);
    await expect(main.getByRole('heading', { name: 'Distribución por tipo de cultivo' })).toBeVisible();
    const legend = main.getByRole('list', { name: 'Sectores por tipo de cultivo' });
    await expect(legend.getByRole('listitem')).toHaveCount(5);
    await expect(legend.getByRole('listitem').first()).toContainText('Tipo de cultivo sintético');
    await expect(legend.getByRole('listitem').first()).toContainText('4');
    const detail = main.getByRole('region', { name: 'Detalle de parcelas y sectores' });
    for (const name of ['Fresas', 'Arándanos', 'Frambuesas', 'Moras']) {
      await expect(legend.getByRole('listitem').filter({ hasText: name })).toContainText('0');
      await expect(detail.getByRole('heading', { name })).toBeVisible();
    }
    await expect(detail.getByText('No hay sectores para este tipo de cultivo.')).toHaveCount(4);
    await expect(detail.getByRole('row')).toHaveCount(5);
    await expect(detail.getByRole('row').filter({ hasText: 'Parcela sintética A' })).toHaveCount(2);
    await expect(detail.getByRole('row').filter({ hasText: 'Parcela sintética B' })).toHaveCount(2);
    await expect(main.getByLabel('Icono de Tipo de cultivo sintético').locator('svg')).toBeVisible();
    await noOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`${role}-dashboard-1280.png`), fullPage: true });
    await detail.getByRole('heading', { name: 'Moras' }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(`${role}-dashboard-1280-lower.png`) });

    if (role === 'admin') {
      const cards = summary.locator('a[href^="/dashboard/"]');
      await expect(cards).toHaveCount(6);
      const targets = [
        '/dashboard/aplicaciones?estado=pendiente',
        '/dashboard/inventario?estado=bajo_minimo_actual',
        '/dashboard/inventario?estado=bajo_minimo_proyectado',
        '/dashboard/inventario?estado=deficit_proyectado',
        '/dashboard/inventario/incidencias?estado=abierta',
        '/dashboard/inventario/notificaciones',
      ];
      for (const [index, target] of targets.entries()) {
        await expect(cards.nth(index)).toHaveAttribute('href', target);
        const displayed = Number(await cards.nth(index).locator('strong').innerText());
        expect(Number.isInteger(displayed)).toBe(true);
        await page.goto(target);
        const pagination = await page.getByRole('navigation', { name: 'Paginación' }).innerText();
        const total = Number(pagination.match(/· (\d+) resultados/)?.[1]);
        if (index < 5) expect(displayed).toBe(total);
        else {
          expect(displayed).toBeLessThanOrEqual(total);
          expect(displayed).toBe(await page.locator('article').filter({ hasText: 'Sin leer' }).count());
        }
        await page.goto('/dashboard');
      }
    }

    await page.setViewportSize({ width: 768, height: 900 });
    await noOverflow(page);
    await page.setViewportSize({ width: 390, height: 920 });
    await noOverflow(page);
    await expect(detail.getByRole('row')).toHaveCount(5);
    await page.screenshot({ path: testInfo.outputPath(`${role}-dashboard-390.png`), fullPage: true });

    await legend.getByRole('listitem').first().locator('span').nth(1).evaluate((element) => {
      element.textContent = 'Tipo de cultivo de nombre extraordinariamente largo para comprobar el ajuste en móvil';
    });
    await detail.getByRole('row').nth(1).getByRole('cell').nth(1).evaluate((element) => {
      element.textContent = 'Parcela de nombre extraordinariamente largo para comprobar el ajuste en móvil';
    });
    await noOverflow(page);
  });
}
