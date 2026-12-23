import { CONFIG_INICIAL, type Config } from '../dominio/config';
import { fechaLocal, type FechaLocal } from '../dominio/fechas';
import type { Comida, ComidaGuardada, DiaRutina, EjercicioDeRutina, Serie, Sesion } from '../dominio/tipos';
import { db } from './db';

export const nuevoId = () => crypto.randomUUID();
export const horaActual = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// --- Ajustes ---
export async function leerConfig(): Promise<Config> {
  return { ...CONFIG_INICIAL, ...((await db.ajustes.get('config'))?.valor as Partial<Config> | undefined) };
}
export const guardarConfig = (c: Config) => db.ajustes.put({ clave: 'config', valor: c });

export interface Descanso { inicio: number; seg: number }
export const empezarDescanso = (seg: number) =>
  db.ajustes.put({ clave: 'descanso', valor: { inicio: Date.now(), seg } satisfies Descanso });
export const quitarDescanso = () => db.ajustes.delete('descanso');

// --- Entrenamiento ---
export const sesionAbierta = async () => (await db.sesiones.toArray()).filter((s) => s.fin === undefined).sort((a, b) => b.inicio - a.inicio)[0];

/** Abre un entrenamiento, o devuelve el que ya estaba abierto. */
export async function iniciarSesion(dia?: DiaRutina): Promise<string> {
  return db.transaction('rw', db.sesiones, async () => {
    const abierta = await sesionAbierta();
    if (abierta) return abierta.id;
    const s: Sesion = {
      id: nuevoId(), fecha: fechaLocal(), inicio: Date.now(), nombreDia: dia?.nombre ?? 'Entrenamiento libre',
      plan: dia ? dia.ejercicios.map((e) => ({ ...e })) : [], ...(dia ? { diaRutinaId: dia.id } : {}),
    };
    await db.sesiones.add(s);
    return s.id;
  });
}

export async function terminarSesion(id: string) {
  await db.sesiones.update(id, { fin: Date.now() });
  await quitarDescanso();
}
export async function borrarSesion(id: string) {
  await db.transaction('rw', db.sesiones, db.series, db.ajustes, async () => {
    const s = await db.sesiones.get(id);
    if (s?.fin === undefined) await db.ajustes.delete('descanso');
    await db.series.where('sesionId').equals(id).delete();
    await db.sesiones.delete(id);
  });
}

export async function guardarSerie(sesion: Sesion, ejercicioId: string, x: Pick<Serie, 'pesoKg' | 'reps' | 'rir' | 'calentamiento'>) {
  const id = nuevoId();
  await db.transaction('rw', db.series, async () => {
    const orden = Math.max(0, ...(await db.series.where('sesionId').equals(sesion.id).toArray()).map((s) => s.orden)) + 1;
    await db.series.add({ id, sesionId: sesion.id, ejercicioId, fecha: sesion.fecha, orden, ...x });
  });
  return id;
}

/** Series de la última sesión anterior en que se hizo el ejercicio. */
export async function seriesAnteriores(ejercicioId: string, sesion: Sesion): Promise<Serie[]> {
  const series = await db.series.where('[ejercicioId+fecha]').between([ejercicioId, ''], [ejercicioId, sesion.fecha], true, true).toArray();
  const ids = [...new Set(series.filter((s) => !s.calentamiento).map((s) => s.sesionId))].filter((id) => id !== sesion.id);
  const previa = (await db.sesiones.bulkGet(ids)).filter((s) => s !== undefined && s.inicio < sesion.inicio).sort((a, b) => b!.inicio - a!.inicio)[0];
  return previa ? series.filter((s) => s.sesionId === previa.id).sort((a, b) => a.orden - b.orden) : [];
}

/** Cambia un ejercicio por otro. Si ya tenía series, esas se conservan y el nuevo va a continuación. */
export async function sustituir(sesionId: string, indice: number, nuevoEjercicioId: string) {
  await db.transaction('rw', db.sesiones, db.series, async () => {
    const s = await db.sesiones.get(sesionId);
    const actual = s?.plan[indice];
    if (!s || !actual) return;
    const hechas = await db.series.where('sesionId').equals(sesionId).filter((x) => x.ejercicioId === actual.ejercicioId && !x.calentamiento).count();
    const nuevo = { ...actual, ejercicioId: nuevoEjercicioId, saltado: false };
    const plan = [...s.plan];
    if (hechas) plan.splice(indice, 1, { ...actual, series: hechas }, { ...nuevo, series: Math.max(1, actual.series - hechas) });
    else plan[indice] = nuevo;
    await db.sesiones.update(sesionId, { plan });
  });
}

export const PLAN_NUEVO: Omit<EjercicioDeRutina, 'ejercicioId'> = { series: 3, repsMin: 8, repsMax: 12, rirObjetivo: 2, descansoSeg: 90 };

/** Siguiente día de gym en la rotación, según el último entrenado. */
export async function diaQueToca(): Promise<DiaRutina | undefined> {
  const dias = (await db.diasRutina.orderBy('orden').toArray()).filter((d) => d.lugar === 'gym' && d.ejercicios.length);
  const ids = new Set(dias.map((d) => d.id));
  const ultima = (await db.sesiones.toArray()).filter((s) => s.diaRutinaId && ids.has(s.diaRutinaId)).sort((a, b) => b.inicio - a.inicio)[0];
  return dias[(dias.findIndex((d) => d.id === ultima?.diaRutinaId) + 1) % dias.length];
}

// --- Comida ---
export async function usarGuardada(g: ComidaGuardada, fecha: FechaLocal) {
  const id = nuevoId();
  await db.transaction('rw', db.comidas, db.comidasGuardadas, async () => {
    await db.comidas.add({ id, fecha, hora: horaActual(), nombre: g.nombre, items: g.items, origen: 'guardada' });
    await db.comidasGuardadas.update(g.id, { usos: g.usos + 1 });
  });
  return async () => {
    await db.transaction('rw', db.comidas, db.comidasGuardadas, async () => {
      await db.comidas.delete(id);
      await db.comidasGuardadas.update(g.id, { usos: g.usos });
    });
  };
}
export async function guardarComida(c: Comida, enMisComidas: boolean) {
  await db.transaction('rw', db.comidas, db.comidasGuardadas, async () => {
    await db.comidas.put(c);
    if (enMisComidas) await db.comidasGuardadas.add({ id: nuevoId(), nombre: c.nombre, items: c.items, usos: 1 });
  });
}
export async function guardarMeta(kcal: number, protG: number) {
  const desde = fechaLocal();
  const deHoy = await db.metas.where('desde').equals(desde).first();
  await db.metas.put({ id: deHoy?.id ?? nuevoId(), desde, kcal, protG });
}
