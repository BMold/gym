import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const serie = async (page: Page, peso?: string, reps?: string) => {
  if (peso) await page.getByLabel(/^(Peso \(kg\)|Kg por mancuerna)$/).fill(peso);
  if (reps) await page.getByLabel('Repeticiones', { exact: true }).fill(reps);
  await page.getByRole('button', { name: /^Guardar serie/ }).click();
};

test('registra sin internet, recarga y continúa; la siguiente sesión sugiere subir', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true);

  await page.getByRole('button', { name: 'Empezar Día A' }).click();
  await expect(page.getByRole('heading', { name: 'Hack squat' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escribe el peso' })).toBeDisabled();
  await serie(page, '80,5', '10');
  await expect(page.getByText('80,5 kg × 10, RIR 2')).toBeVisible();
  await expect(page.getByRole('timer')).toContainText(/1:5\d|2:00/);

  await page.reload();
  await expect(page.getByText('80,5 kg × 10, RIR 2')).toBeVisible();
  await expect(page.getByRole('timer')).toBeVisible();

  // La segunda serie respeta el peso de hoy
  await expect(page.getByLabel('Peso (kg)', { exact: true })).toHaveValue('80,5');
  await serie(page, undefined, '10');
  await expect(page.getByText('2 guardada')).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  const hechas = page.getByText('80,5 kg × 10, RIR 2');
  await expect(hechas).toHaveCount(1);
  await serie(page, undefined, '10');
  await expect(hechas).toHaveCount(2);
  await serie(page, undefined, '10');

  // Con las series completas pasa solo al siguiente ejercicio
  await expect(page.getByRole('heading', { name: 'Press inclinado con mancuernas' })).toBeVisible();
  await page.getByRole('button', { name: 'Sustituir' }).click();
  await page.getByRole('button', { name: 'Press de banca' }).click();
  await expect(page.getByRole('heading', { name: 'Press de banca' })).toBeVisible();
  await page.getByRole('button', { name: 'Saltar' }).click();
  await expect(page.getByRole('heading', { name: 'Jalón al pecho' })).toBeVisible();

  await page.getByRole('button', { name: 'Terminar entrenamiento' }).click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await expect(page.getByText('Día A completado')).toBeVisible();

  await page.getByRole('link', { name: 'Entrenar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Empezar Día B' })).toBeVisible();
  await page.getByRole('button', { name: /Día A/ }).click();
  await expect(page.getByText('Llegaste al tope: sube a 85,5 kg y vuelve a 6 repeticiones')).toBeVisible();
  await expect(page.getByLabel('Peso (kg)', { exact: true })).toHaveValue('85,5');
});

test('exportar, borrar e importar recupera todo; un archivo roto no cambia nada', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar Día A' }).click();
  // "Hoy" también tiene un campo Peso (kg): hay que esperar al entrenamiento.
  await expect(page.getByRole('heading', { name: 'Hack squat' })).toBeVisible();
  await serie(page, '80', '8');
  await expect(page.getByText('80 kg × 8, RIR 2')).toBeVisible();
  await page.getByRole('link', { name: 'Ajustes' }).click();
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar datos' }).click();
  const texto = readFileSync(await (await descarga).path(), 'utf8');

  await page.getByText('Borrar datos', { exact: true }).click();
  await page.getByRole('button', { name: 'Borrar todos los datos' }).click();
  await page.getByRole('button', { name: 'Borrar todo', exact: true }).click();
  await page.getByRole('link', { name: 'Hoy', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Empezar Día A' })).toBeVisible();

  await page.getByRole('link', { name: 'Ajustes' }).click();
  const importar = page.getByLabel('Importar datos');
  await importar.setInputFiles({ name: 'roto.json', mimeType: 'application/json', buffer: Buffer.from(texto.slice(0, 500)) });
  await expect(page.getByRole('alert')).toContainText('Tus datos no cambiaron');
  await importar.setInputFiles({ name: 'ok.json', mimeType: 'application/json', buffer: Buffer.from(texto) });
  await page.getByRole('button', { name: 'Reemplazar datos' }).click();
  await expect(page.getByText('Datos importados')).toBeVisible();
  const otra = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar datos' }).click();
  expect(JSON.parse(readFileSync(await (await otra).path(), 'utf8')).datos).toEqual(JSON.parse(texto).datos);
});

test('entrenamiento dictado: obliga a completar el RIR', async ({ page }) => {
  await page.goto('/#/entrenar/dictar');
  await page.getByLabel('Tus notas').fill('hack squat 80x8');
  await page.getByRole('button', { name: 'Copiar instrucciones' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Hack squat;');
  await page.getByText('Pegar a mano').click();
  await page.getByLabel('Respuesta de Claude').fill('{"version":1,"tipo":"entrenamiento","series":[{"ejercicio":"Hack squat","pesoKg":80,"reps":8,"rir":null}],"sin_reconocer":["zancadas"]}');
  await page.getByRole('button', { name: 'Revisar' }).click();
  await expect(page.getByText('zancadas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Completa el RIR' })).toBeDisabled();
  await page.getByLabel('RIR (falta)').fill('2');
  await page.getByRole('button', { name: 'Guardar entrenamiento' }).click();
  await expect(page.getByText('80 kg × 8, RIR 2')).toBeVisible();
});

test('en un celular de 360 px todo el registro cabe sin desplazarse', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar Día A' }).click();
  await expect(page.getByRole('heading', { name: 'Hack squat' })).toBeVisible();
  const peso = page.getByLabel('Peso (kg)', { exact: true });
  await peso.fill('102,5');
  expect(await peso.evaluate((i: HTMLInputElement) => i.scrollWidth <= i.clientWidth)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole('button', { name: 'Guardar serie 1' })).toBeInViewport({ ratio: 1 });
  // Con el descanso en marcha, la escala de RIR sigue por encima del botón.
  await page.getByRole('button', { name: 'Guardar serie 1' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  const boton = await page.getByRole('button', { name: 'Guardar serie 2' }).boundingBox();
  const escala = await page.getByRole('group', { name: /Cuántas más podías/ }).boundingBox();
  expect(escala!.y + escala!.height).toBeLessThanOrEqual(boton!.y);
});
