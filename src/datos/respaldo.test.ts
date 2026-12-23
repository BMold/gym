import 'fake-indexeddb/auto';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { BaseDatos } from './db';
import { borrarTodo, crearRespaldo, leerRespaldo, restaurar } from './respaldo';

let db: BaseDatos;
beforeEach(async () => {
  db = new BaseDatos('respaldo');
  await db.sesiones.add({ id: 's', fecha: '2026-12-01', inicio: 1, nombreDia: 'Día A', plan: [{ ejercicioId: 'jalon', series: 3, repsMin: 8, repsMax: 12, rirObjetivo: 2, descansoSeg: 90, saltado: true }] });
  await db.series.add({ id: 'x', sesionId: 's', ejercicioId: 'jalon', fecha: '2026-12-01', orden: 1, pesoKg: 52.5, reps: 8, rir: 1.5, calentamiento: false });
  await db.comidas.add({ id: 'c', fecha: '2026-12-01', hora: '12:30', nombre: 'Almuerzo', origen: 'ia', confianza: 'media', items: [{ nombre: 'Arroz', g: 150, kcal: 195, prot: 4, carb: 42, grasa: 0.5 }] });
  await db.comidasGuardadas.add({ id: 'g', nombre: 'Avena', usos: 3, items: [] });
  await db.mediciones.add({ id: 'm', fecha: '2026-12-01', pesoKg: 70.4 });
  await db.metas.add({ id: 'me', desde: '2026-12-01', kcal: 2800, protG: 130 });
  await db.actividades.add({ id: 'a', fecha: '2026-12-01', tipo: 'futbol', minutos: 60, intensidad: 3 });
  await db.ajustes.add({ clave: 'config', valor: { protMinPorKg: 1.8, protMaxPorKg: 2, ritmoMin: 0.2, ritmoMax: 0.4, seriesReferencia: 12, ajusteKcal: 100 } });
});
afterEach(async () => { await db.delete(); });

it('exportar, borrar e importar deja los datos idénticos', async () => {
  const antes = await crearRespaldo(db);
  await borrarTodo(db);
  expect(await db.sesiones.count()).toBe(0);
  await restaurar(db, leerRespaldo(JSON.stringify(antes)));
  const despues = await crearRespaldo(db);
  expect(despues).toEqual({ ...antes, exportado: despues.exportado });
});

it('rechaza archivos inválidos sin tocar lo existente', async () => {
  const antes = await crearRespaldo(db);
  const texto = JSON.stringify(antes);
  const rotos = [
    '', 'hola', '{}', 'null', texto.slice(0, -20), texto.replace('"pesoKg":52.5', '"pesoKg":-5'),
    texto.replace('"version":1', '"version":9'), texto.replace('"sesionId":"s"', '"sesionId":"otra"'),
    texto.replace('2026-12-01', '2026-02-31'),
  ];
  for (const r of rotos) expect(() => leerRespaldo(r)).toThrow();
  expect((await crearRespaldo(db)).datos).toEqual(antes.datos);
});
