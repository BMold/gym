import { expect, test } from '@playwright/test';

const JSON_OK = '{"version":1,"tipo":"comida","nombre":"Almuerzo","items":[{"nombre":"Arroz","g":150,"kcal":195,"prot":4,"carb":42,"grasa":0.5},{"nombre":"Pollo","g":100,"kcal":165,"prot":31,"carb":0,"grasa":3.6}],"confianza":"media"}';

test('pega, corrige gramos, guarda y repite con un toque', async ({ page }) => {
  await page.goto('/#/comida');
  await page.getByRole('link', { name: 'Definir metas' }).click();
  await page.getByLabel('Calorías al día').fill('2800');
  await page.getByLabel('Proteína al día').fill('130');
  await page.getByRole('button', { name: 'Guardar metas' }).click();

  await page.getByRole('link', { name: 'Con una foto' }).click();
  await page.getByRole('button', { name: 'Copiar instrucciones' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('"tipo":"comida"');
  await page.evaluate((t) => navigator.clipboard.writeText(t), `Claro:\n\`\`\`json\n${JSON_OK}\n\`\`\``);
  await page.getByRole('button', { name: 'Pegar respuesta' }).click();

  await page.getByLabel('Gramos').first().fill('300');
  await expect(page.getByText('390 kcal')).toBeVisible();
  await page.getByRole('button', { name: 'Corregir valores' }).first().click();
  await expect(page.getByLabel('kcal')).toHaveValue('390');
  await expect(page.getByText('555 kcal')).toBeVisible();
  await page.getByLabel('Añadir a Mis comidas').check();
  await page.getByRole('button', { name: 'Guardar comida' }).click();
  await expect(page.getByText('de 2800 kcal')).toContainText('555');

  await page.getByRole('button', { name: /Almuerzo/ }).click();
  await expect(page.getByText('de 2800 kcal')).toContainText('1110');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByText('de 2800 kcal')).toContainText('555');
});

test('un JSON roto no guarda nada y conserva el texto', async ({ page }) => {
  await page.goto('/#/comida/pegar');
  await page.getByText('Pegar a mano').click();
  for (const [roto, error] of [
    [JSON_OK.slice(0, -40), 'cortado'], [JSON_OK.replace('"kcal":195,', ''), 'Alimento 1, kcal: falta'], [JSON_OK.replace('"prot":4', '"prot":-4'), 'no puede ser negativo'],
  ] as const) {
    await page.getByLabel('Respuesta de Claude').fill(roto);
    await page.getByRole('button', { name: 'Revisar' }).click();
    await expect(page.getByRole('alert')).toContainText(error);
    await expect(page.getByLabel('Respuesta de Claude')).toHaveValue(roto);
  }
  await page.getByRole('link', { name: 'Volver' }).click();
  await expect(page.getByText('Todavía no hay ninguna.')).toBeVisible();
});

test('recibe texto con Compartir, también sin internet', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);
  await page.evaluate((t) => {
    const f = document.createElement('form');
    f.method = 'POST'; f.enctype = 'multipart/form-data'; f.action = './compartir';
    const i = document.createElement('textarea');
    i.name = 'text'; i.value = t;
    f.append(i); document.body.append(f); f.submit();
  }, JSON_OK);
  await expect(page.getByRole('heading', { name: 'Revisa la comida' })).toBeVisible();
  await expect(page.getByLabel('Nombre de la comida')).toHaveValue('Almuerzo');
});
