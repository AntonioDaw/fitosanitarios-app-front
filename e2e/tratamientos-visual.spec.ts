import { expect, test, type Page } from '@playwright/test';

const ruta = '/dashboard/tratamientos';
const muestra = 'Tratamiento sintético versionado';
const desplegable = 'Preparar nueva receta';
const anchos = [1280, 768, 390];

async function entrar(page: Page, rol: 'admin' | 'user' = 'admin') {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(rol === 'admin' ? 'admin-inventario@example.test' : 'campo-inventario@example.test');
  await page.getByLabel('Contraseña').fill(process.env.E2E_PASSWORD!);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
}

async function abrir(page: Page, nombre = muestra) {
  await page.goto(ruta + '?search=' + encodeURIComponent(nombre));
  await page.getByRole('link', { name: nombre }).click();
  await expect(page.getByRole('heading', { name: nombre })).toBeVisible({ timeout: 20_000 });
}

function boton(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

function dosis(page: Page) {
  return page.getByRole('textbox', { name: /líquido sintético · dosis/ });
}

async function cabe(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await page.locator('div:has(> main), main, main :is(form,fieldset,section,summary,li,th,td,dialog[open],label)')
    .evaluateAll(nodes => nodes.filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 2).map(n => n.outerHTML.slice(0, 145)))).toEqual([]);
}

async function captura(page: Page, nombre: string, width: number) {
  await page.setViewportSize({ width, height: width === 1280 ? 1024 : 891 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const modal = await page.getByRole('dialog').isVisible();
  if (width === 1280 && !modal) {
    const altura = await page.locator('main').evaluate(n => n.scrollHeight + 160);
    await page.setViewportSize({ width, height: Math.max(1024, altura) });
  }
  await cabe(page);
  await page.screenshot({ path: test.info().outputPath(`${nombre}-${width}.png`), fullPage: !modal,
    style: 'nextjs-portal { display: none !important; }' });
}

async function zoom(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  await cabe(page);
  const titulo = await page.getByRole('heading', { name: 'Tratamientos', level: 2, exact: true }).boundingBox();
  const avisos = await page.getByRole('link', { name: /Notificaciones de inventario/ }).boundingBox();
  expect(titulo && avisos && (titulo.x + titulo.width <= avisos.x || titulo.y + titulo.height <= avisos.y)).toBe(true);
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
}

test.beforeEach(() => test.setTimeout(100_000));

test('tratamientos: filtros, teclado, paginación, nombres largos y doce versiones', async ({ page }) => {
  await entrar(page);
  await page.goto(ruta);
  const buscar = page.getByRole('searchbox', { name: 'Buscar' });
  await buscar.fill('Tratamiento paginado');
  await page.keyboard.press('Tab');
  const estado = page.getByRole('combobox', { name: 'Estado' });
  await expect(estado).toBeFocused();
  await estado.selectOption('1');
  await boton(page, 'Aplicar filtros').click();
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 1 de 2 · 12 resultados');
  for (const width of anchos) await captura(page, 'listado', width);
  await zoom(page);
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await expect(page).toHaveURL(/search=Tratamiento\+paginado&estado=1&page=2/);
  await page.getByRole('link', { name: 'Tratamiento paginado 11' }).click();
  await expect(page.getByRole('heading', { name: /Receta vigente · versión 12/ })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('link', { name: 'Siguiente' }).click();
  await page.locator('summary').filter({ hasText: 'Versión 1 ·' }).click();
  await expect(page.getByText(/Revisión 1$/)).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Paginación' })).toContainText('Página 2 de 2');
  await page.goto(ruta + '?search=ningunoE2E');
  await expect(page.getByText('No hay tratamientos para esta consulta.')).toBeVisible();
});

test('tratamientos: detalle, precisión, historial y preparación desplegada', async ({ page }) => {
  await entrar(page);
  await abrir(page);
  const vigente = page.getByRole('region', { name: /Receta vigente/ });
  await expect(vigente).toContainText('15:00:00');
  await expect(vigente).toContainText('responsable #');
  await expect(vigente).toContainText('3.000000 ml/L');
  await expect(vigente).toContainText('2.000000 g/L');
  for (const width of anchos) await captura(page, 'detalle', width);
  const preparar = page.getByText(desplegable);
  await preparar.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await dosis(page).fill('0,0000001');
  await boton(page, 'Publicar receta').click();
  await expect(page.getByRole('form', { name: 'Nueva receta' }).getByRole('alert')).toContainText('hasta 6 decimales');
  await expect(page.getByRole('form', { name: 'Nueva receta' }).getByRole('alert')).toBeFocused();
  await dosis(page).fill('3,0');
  await page.getByLabel('Motivo (opcional)').fill('Ajuste de dosis');
  await boton(page, 'Publicar receta').click();
  await expect(page.getByText(/No se creó una versión/)).toBeVisible();
  await expect(page.getByLabel('Motivo (opcional)')).toHaveValue('Ajuste de dosis');
  await dosis(page).fill('3,123456');
  for (const width of anchos) await captura(page, 'preparacion', width);
  await zoom(page);
  await preparar.click();
  await page.locator('summary').filter({ hasText: 'Versión 1 ·' }).click();
  const historial = page.getByRole('region', { name: 'Historial de recetas' });
  await expect(historial).toContainText('8:00:00');
  await expect(historial).toContainText('1.000000 g/L');
  await captura(page, 'historial', 1280);
  await captura(page, 'historial', 390);
});

test('tratamientos: trabajador solo lee y tiene denegada el alta', async ({ page }) => {
  await entrar(page, 'user');
  await page.goto(ruta);
  await expect(page.getByRole('link', { name: 'Nuevo tratamiento' })).toHaveCount(0);
  await page.getByRole('link', { name: muestra }).click();
  await expect(page.locator('main header').getByText('Cultivo sintético v2')).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Versión 1 ·' }).click();
  await expect(page.locator('main form, main dialog, main button, main textarea')).toHaveCount(0);
  await expect(page.getByText(desplegable)).toHaveCount(0);
  for (const width of anchos) await captura(page, 'trabajador', width);
  await page.goto(ruta + '/nuevo');
  await expect(page).toHaveURL(/\/nopermitido$/);
});

test('tratamientos: carga, error y reintento', async ({ page, baseURL }) => {
  await entrar(page);
  const name = 'e2e_tratamientos_fault';
  await page.context().addCookies([{ name, value: 'query', url: baseURL! }]);
  await page.goto(ruta);
  await expect(page.getByText('Comprueba la conexión e inténtalo de nuevo.')).toBeVisible();
  await page.context().clearCookies({ name });
  await boton(page, 'Reintentar').click();
  await expect(page.getByRole('region', { name: 'Listado de tratamientos' })).toBeVisible();
  await page.context().addCookies([{ name, value: 'loading', url: baseURL! }]);
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Tratamientos' }).click();
  await expect(page.getByText('Cargando tratamientos…')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Listado de tratamientos' })).toBeVisible();
});

test('tratamientos: alta, cultivos, catálogo paginado, edición, confirmación y fin', async ({ page }) => {
  await entrar(page);
  await page.goto(ruta + '/nuevo');
  const nombre = 'Tratamiento de ensayo';
  const descripcion = page.getByLabel('Nombre o descripción');
  await descripcion.fill(nombre);
  await page.getByLabel('Tipo de cultivo').selectOption({ label: 'Tipo de cultivo sintético' });
  await page.getByRole('checkbox', { name: 'Cultivo sintético v2' }).check();
  const buscar = page.getByRole('searchbox');
  await page.route('**/dashboard/tratamientos/nuevo', (route) => route.abort(), { times: 1 });
  await buscar.press('Enter');
  await expect(page.getByText('No se pudo consultar el catálogo. Vuelve a buscar.')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Cultivo sintético v2' })).toBeChecked();
  await buscar.fill('Producto paginado E2E');
  await buscar.press('Enter');
  await expect(page.getByText('Página 1 de 2')).toBeVisible();
  await expect(boton(page, 'Añadir Producto paginado E2E 01')).toHaveCount(0);
  await boton(page, 'Siguiente').click();
  await boton(page, 'Añadir Producto paginado E2E 11').click();
  const dosisSolida = page.getByRole('textbox', { name: /E2E 11 · dosis/ });
  await expect(dosisSolida).toBeFocused();
  await dosisSolida.fill('0,000001');
  await expect(boton(page, 'Añadir Producto paginado E2E 11')).toHaveCount(0);
  await buscar.fill('inexistenteE2E');
  await buscar.press('Enter');
  await expect(page.getByText(/Esta página no contiene productos/)).toBeVisible();
  await buscar.fill('líquido sintético');
  await buscar.press('Enter');
  await boton(page, 'Añadir Producto líquido sintético').click();
  await dosis(page).fill('1,999999');
  await page.getByLabel('Motivo (opcional)').fill('Primera formulación');
  for (const width of anchos) await captura(page, 'alta', width);
  await boton(page, 'Crear y activar tratamiento').click();
  await expect(page.getByRole('heading', { name: nombre })).toBeVisible();
  const vigente = page.getByRole('region', { name: /Receta vigente/ });
  await expect(vigente).toContainText('0.000001 g/L');
  await expect(vigente).toContainText('1.999999 ml/L');
  await expect(vigente).toContainText('Primera formulación');
  const largo = 'L'.repeat(250);
  await descripcion.fill(largo);
  await boton(page, 'Guardar descripción').click();
  await expect(page.getByRole('heading', { name: largo })).toBeVisible();
  await cabe(page);
  await descripcion.fill(nombre);
  await boton(page, 'Guardar descripción').click();
  await expect(page.getByRole('heading', { name: nombre })).toBeVisible();
  const fin = boton(page, 'Finalizar tratamiento');
  await fin.click();
  await expect(boton(page, 'Cancelar')).toBeFocused();
  await captura(page, 'confirmacion', 390);
  await page.keyboard.press('Escape');
  await expect(fin).toBeFocused();
  await fin.click();
  await boton(page, 'Confirmar finalización').click();
  await expect(page.getByText(/Fin de vigencia/)).toBeVisible();
  await expect(page.getByRole('heading', { name: nombre })).toBeFocused();
  await expect(page.getByRole('heading', { name: /Última receta publicada/ })).toBeVisible();
  await expect(fin).toHaveCount(0);
  await expect(page.getByText(desplegable)).toHaveCount(0);
  await descripcion.fill(nombre + ' cerrado');
  await boton(page, 'Guardar descripción').click();
  await expect(page.getByRole('heading', { name: nombre + ' cerrado' })).toBeVisible();
  await captura(page, 'finalizado', 390);
  await page.goto(ruta + '?estado=2');
  await expect(page.getByRole('link', { name: nombre + ' cerrado' })).toBeVisible();
});

test('tratamientos: dos sesiones, conflicto 409, comparación y publicación explícita', async ({ page, browser }) => {
  const otra = await browser.newPage();
  try {
    await entrar(page);
    await entrar(otra);
    for (const p of [page, otra]) {
      await abrir(p, 'Tratamiento paginado 02');
      await p.getByText(desplegable).click();
    }
    await dosis(page).fill('1,000001');
    await page.getByLabel('Motivo (opcional)').fill('Ajuste de primera sesión');
    await dosis(otra).fill('2,500001');
    await otra.getByLabel('Motivo (opcional)').fill('Ajuste de segunda sesión');
    await boton(page, 'Publicar receta').click();
    await expect(page.getByRole('heading', { name: /Receta vigente · versión 2/ })).toBeVisible();
    const publicar = boton(otra, 'Publicar receta');
    await publicar.click();
    await expect(otra.getByRole('form', { name: 'Nueva receta' }).getByRole('alert')).toContainText('Otra sesión');
    await expect(publicar).toBeDisabled();
    await boton(otra, 'Consultar receta vigente').click();
    await expect(otra.getByRole('form')).toContainText('1.000001 ml/L');
    await expect(otra.getByRole('form')).toContainText('Borrador · 2,500001 ml/L');
    await expect(otra.getByRole('heading', { name: /Receta vigente · versión 2/ })).toBeVisible();
    await expect(dosis(otra)).toHaveValue('2,500001');
    await expect(otra.getByLabel('Motivo (opcional)')).toHaveValue('Ajuste de segunda sesión');
    await captura(otra, 'conflicto', 390);
    await boton(otra, 'Usar esta versión como base y conservar mi borrador').click();
    await expect(otra.getByRole('form')).toContainText('Borrador basado en la versión 2');
    await publicar.click();
    await expect(otra.getByRole('heading', { name: /Receta vigente · versión 3/ })).toBeVisible();
    await otra.reload();
    await expect(otra.getByRole('region', { name: /Receta vigente/ })).toContainText('2.500001 ml/L');
    const historial = otra.getByRole('region', { name: 'Historial de recetas' });
    await expect(historial.locator('summary')).toHaveCount(3);
    await historial.locator('summary').nth(1).click();
    await expect(historial.getByText(/Ajuste de primera sesión/)).toBeVisible();
    await captura(otra, 'versiones', 1280);
  } finally { await otra.close(); }
});

test('tratamientos: respuesta perdida después de publicar sin reenviar', async ({ page }) => {
  await entrar(page);
  await abrir(page, 'Tratamiento paginado 03');
  await page.getByText(desplegable).click();
  await dosis(page).fill('0,123456');
  let envios = 0;
  await page.route('**/dashboard/tratamientos/*', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    envios++;
    const r = await route.fetch();
    expect(r.ok()).toBeTruthy();
    await route.abort();
  });
  const publicar = boton(page, 'Publicar receta');
  await publicar.click();
  await expect(page.getByRole('form', { name: 'Nueva receta' }).getByRole('alert')).toContainText('Envío bloqueado');
  await expect(publicar).toBeDisabled();
  await captura(page, 'incierto', 390);
  await page.unrouteAll({ behavior: 'wait' });
  await boton(page, 'Consultar receta vigente').click();
  await expect(page.getByRole('form')).toContainText('0.123456 ml/L');
  await expect(publicar).toBeDisabled();
  await expect(page.getByText(/Usar esta versión/)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Receta vigente · versión 2/ })).toBeVisible();
  await expect(page.locator('#historial ~ details')).toHaveCount(2);
  expect(envios).toBe(1);
});

test('tratamientos: otra sesión finaliza y el borrador obsoleto no se puede publicar', async ({ page, browser }) => {
  const otra = await browser.newPage();
  try {
    await entrar(page);
    await entrar(otra);
    await abrir(page, 'Tratamiento paginado 04');
    await abrir(otra, 'Tratamiento paginado 04');
    await page.getByText(desplegable).click();
    await dosis(page).fill('4,5');
    await boton(otra, 'Finalizar tratamiento').click();
    await boton(otra, 'Confirmar finalización').click();
    await expect(otra.getByText(/Fin de vigencia/)).toBeVisible();
    await boton(page, 'Publicar receta').click();
    await boton(page, 'Consultar receta vigente').click();
    await expect(page.getByText(/ya no está activo/)).toBeVisible();
    await expect(boton(page, 'Publicar receta')).toBeDisabled();
    await expect(dosis(page)).toHaveValue('4,5');
    await boton(page, 'Actualizar detalle').click();
    await expect(page.getByRole('heading', { name: 'Última receta publicada · versión 1' })).toBeVisible();
    await expect(page.getByText(desplegable)).toHaveCount(0);
    await expect(boton(page, 'Finalizar tratamiento')).toHaveCount(0);
  } finally { await otra.close(); }
});

test('tratamientos: sesión de trabajador en un formulario de administrador ya abierto', async ({ page, context }) => {
  await entrar(page);
  await abrir(page, 'Tratamiento paginado 05');
  await page.getByText(desplegable).click();
  await dosis(page).fill('0,135');
  const acceso = await context.newPage();
  await acceso.goto('/dashboard');
  await boton(acceso, 'Cerrar sesión').click();
  await expect(acceso).toHaveURL(/\/login$/);
  await entrar(acceso, 'user');
  await boton(page, 'Publicar receta').click();
  await expect(page.getByRole('form').getByRole('alert')).toContainText('permisos de administrador');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Receta vigente · versión 1' })).toBeVisible();
  await expect(page.getByText(desplegable)).toHaveCount(0);
});
