import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Serie } from '../dominio/tipos';
import { BaseDatos } from './db';

let db: BaseDatos;
beforeEach(() => { db = new BaseDatos('prueba'); });
afterEach(async () => { await db.delete(); });

const serie = (id: string, ejercicioId: string, fecha: string): Serie => ({
  id, ejercicioId, fecha, sesionId: `s-${fecha}`, orden: 1, pesoKg: 60, reps: 8, rir: 2, calentamiento: false,
});

it('abre el esquema con todas las tablas', async () => {
  await db.open();
  expect(db.tables.map((t) => t.name).sort()).toEqual([
    'actividades', 'ajustes', 'comidas', 'comidasGuardadas', 'diasRutina', 'ejercicios',
    'fotos', 'mediciones', 'metas', 'series', 'sesiones',
  ]);
});

it('encuentra la última serie de un ejercicio por fecha', async () => {
  await db.series.bulkAdd([
    serie('b', 'press', '2026-03-10'), serie('a', 'press', '2026-03-03'), serie('c', 'remo', '2026-03-12'),
  ]);
  const ultima = await db.series.where('[ejercicioId+fecha]')
    .between(['press', Dexie.minKey], ['press', Dexie.maxKey]).last();
  expect(ultima?.id).toBe('b');
});

it('conserva los datos al cerrar y volver a abrir', async () => {
  await db.series.add(serie('a', 'press', '2026-03-03'));
  db.close();
  db = new BaseDatos('prueba');
  expect(await db.series.where('sesionId').equals('s-2026-03-03').count()).toBe(1);
});
