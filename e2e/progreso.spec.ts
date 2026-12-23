import { expect, test } from '@playwright/test';

test('gráficas, gasto y sugerencia coinciden con un caso calculado a mano', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00-04:00'));
  await page.goto('/');
  // Peso plano de 70 kg durante 28 días y 2500 kcal diarias: ritmo 0 %, gasto 2500, sugerencia +150.
  // Press de banca: 60 × 8 RIR 2 = 80; tres sesiones más iguales = estancado.
  await expect(page.getByRole('button', { name: 'Empezar Día A' })).toBeVisible();
  await page.evaluate(() => new Promise<void>((ok, no) => {
    const r = indexedDB.open('progreso-muscular');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction(['mediciones', 'comidas', 'metas', 'sesiones', 'series'], 'readwrite');
      for (let d = 1; d <= 28; d++) {
        const fecha = `2026-12-${String(d).padStart(2, '0')}`;
        t.objectStore('mediciones').put({ id: fecha, fecha, pesoKg: 70, ...(d % 14 === 1 ? { hombrosCm: 120, cinturaCm: 80 } : {}) });
        t.objectStore('comidas').put({ id: fecha, fecha, hora: '12:00', nombre: 'Todo', origen: 'manual', items: [{ nombre: 'x', g: 1, kcal: 2500, prot: 130, carb: 300, grasa: 80 }] });
      }
      t.objectStore('metas').put({ id: 'm', desde: '2026-12-01', kcal: 2500, protG: 130 });
      for (const d of ['07', '14', '21', '28']) {
        const fecha = `2026-12-${d}`;
        t.objectStore('sesiones').put({ id: d, fecha, inicio: Date.parse(`${fecha}T12:00:00-04:00`), fin: Date.parse(`${fecha}T12:45:00-04:00`), nombreDia: 'Día C', diaRutinaId: 'dia-c', plan: [] });
        t.objectStore('series').put({ id: d, sesionId: d, ejercicioId: 'press-banca', fecha, orden: 1, pesoKg: 60, reps: 8, rir: 2, calentamiento: false });
      }
      t.oncomplete = () => { r.result.close(); ok(); };
    };
  }));
  await page.goto('/#/progreso');
  await page.reload();
  await expect(page.getByText('Subes más lento que tu rango: 0 % por semana')).toBeVisible();
  await expect(page.getByText('0 de 1 ejercicios mejoran, 1 sin avance')).toBeVisible();
  const abrir = async (nombre: RegExp) => { await page.goto('/#/progreso'); await page.getByRole('link', { name: nombre }).click(); };
  await abrir(/^Peso/);
  await expect(page.locator('.recharts-surface').first()).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: '70 kg' })).toBeVisible();
  await expect(page.getByText('0 %', { exact: true })).toBeVisible();
  await expect(page.getByText('2500 kcal')).toBeVisible();
  await expect(page.getByText('Sugerencia: +150 kcal')).toBeVisible();
  await abrir(/^Medidas/);
  await expect(page.getByText('1,5', { exact: true }).first()).toBeVisible();
  await abrir(/^Fuerza/);
  await expect(page.getByText('Sin mejorar en 3 sesiones')).toBeVisible();
  await abrir(/^Series por músculo/);
  await expect(page.getByRole('listitem').filter({ hasText: 'Tríceps' })).toContainText('0,5');
  await abrir(/^Resumen del mes/);
  await expect(page.getByText('| Press de banca | 80 | 80 | 0 | sí |')).toBeVisible();
});

test('fotos: guarda, compara y se recupera de su copia', async ({ page }) => {
  await page.goto('/#/progreso?ver=fotos');
  const png = await page.screenshot();
  await page.getByLabel('Elegir foto de frente').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('Foto guardada')).toBeVisible();
  await expect(page.getByRole('img', { name: /Frente/ })).toHaveCount(2);
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar fotos' }).click();
  const ruta = await (await descarga).path();
  await page.getByRole('button', { name: 'Borrar la foto de la derecha' }).click();
  await page.getByRole('button', { name: 'Borrar foto', exact: true }).click();
  await expect(page.getByText('No hay fotos en esta pose')).toBeVisible();
  await page.getByLabel('Importar fotos').setInputFiles(ruta);
  const img = page.getByRole('img', { name: /Frente/ }).first();
  await expect(img).toBeVisible();
  expect(await img.evaluate(async (i: HTMLImageElement) => { await i.decode(); return i.naturalWidth; })).toBeGreaterThan(0);
});
