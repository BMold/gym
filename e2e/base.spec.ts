import { expect, test } from '@playwright/test';

test('recorre las secciones', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto('/');
  for (const nombre of ['Entrenar', 'Comida', 'Progreso']) {
    await page.getByRole('link', { name: nombre, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: nombre })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(page.getByRole('button', { name: 'Exportar datos' })).toBeVisible();
  expect(errores).toEqual([]);
});

test('abre sin internet, también desde cero', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible();

  const nueva = await context.newPage();
  await nueva.goto('/#/ajustes');
  await expect(nueva.getByRole('button', { name: 'Exportar datos' })).toBeVisible();
  expect(await nueva.evaluate(() => document.fonts.load('16px "Archivo Variable"').then((f) => f.length))).toBeGreaterThan(0);
});

test('a las 23:30 en Bolivia sigue siendo el mismo día', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T23:30:00-04:00'));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Martes 22 de diciembre');
});

test('el manifest permite instalarla', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const url = new URL(href!, page.url());
  const manifest = await (await request.get(url.href)).json();
  expect(manifest.display).toBe('standalone');
  for (const icono of manifest.icons) {
    const r = await request.get(new URL(icono.src, url).href);
    expect(r.headers()['content-type']).toBe('image/png');
  }
});
