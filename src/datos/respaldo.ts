import { z } from 'zod';
import { aDate, fechaLocal } from '../dominio/fechas';
import type {
  Actividad, Comida, ComidaGuardada, DiaRutina, Ejercicio, Foto, Item, Medicion, Meta, Musculo, Serie, Sesion,
} from '../dominio/tipos';
import { LISTA_MUSCULOS } from '../dominio/volumen';
import type { BaseDatos } from './db';

const id = z.string().min(1);
const num = z.number().min(0);
const fecha = z.string().refine((f) => { try { aDate(f); return true; } catch { return false; } }, 'fecha inválida');
const rutina = {
  ejercicioId: id, series: num, repsMin: num, repsMax: num, rirObjetivo: num, descansoSeg: num,
};

const ejercicio: z.ZodType<Ejercicio> = z.object({
  id, nombre: z.string(), incrementoKg: num, notas: z.string().optional(), archivado: z.boolean(),
  carga: z.enum(['externa', 'corporal', 'por_mancuerna']),
  musculos: z.array(z.object({ musculo: z.enum(LISTA_MUSCULOS as [Musculo, ...Musculo[]]), factor: z.union([z.literal(1), z.literal(0.5)]) })),
});
const dia: z.ZodType<DiaRutina> = z.object({
  id, nombre: z.string(), orden: z.number(), lugar: z.enum(['gym', 'casa']), ejercicios: z.array(z.object(rutina)),
});
const sesion: z.ZodType<Sesion> = z.object({
  id, fecha, inicio: num, fin: num.optional(), diaRutinaId: id.optional(), nombreDia: z.string(), notas: z.string().optional(),
  plan: z.array(z.object({ ...rutina, saltado: z.boolean().optional() })),
});
const serie: z.ZodType<Serie> = z.object({
  id, sesionId: id, ejercicioId: id, fecha, orden: z.number(), pesoKg: num, reps: num, rir: num, calentamiento: z.boolean(),
});
const actividad: z.ZodType<Actividad> = z.object({
  id, fecha, tipo: z.enum(['futbol', 'otro']), minutos: num, intensidad: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
const item: z.ZodType<Item> = z.object({ nombre: z.string(), g: num, kcal: num, prot: num, carb: num, grasa: num });
const comida: z.ZodType<Comida> = z.object({
  id, fecha, hora: z.string(), nombre: z.string(), items: z.array(item),
  origen: z.enum(['ia', 'manual', 'guardada']), confianza: z.enum(['baja', 'media', 'alta']).optional(),
});
const guardada: z.ZodType<ComidaGuardada> = z.object({ id, nombre: z.string(), items: z.array(item), usos: num });
const cm = num.optional();
const medicion: z.ZodType<Medicion> = z.object({
  id, fecha, pesoKg: cm, cinturaCm: cm, hombrosCm: cm, pechoCm: cm, brazoCm: cm, musloCm: cm,
});
const meta: z.ZodType<Meta> = z.object({ id, desde: fecha, kcal: num, protG: num });
const config = z.object({
  protMinPorKg: num, protMaxPorKg: num, ritmoMin: z.number(), ritmoMax: z.number(), seriesReferencia: num, ajusteKcal: num,
});

const esquema = z.object({
  app: z.literal('progreso-muscular'), tipo: z.literal('respaldo'), version: z.literal(1), exportado: z.string(),
  config: config.optional(),
  datos: z.object({
    ejercicios: z.array(ejercicio), diasRutina: z.array(dia), sesiones: z.array(sesion), series: z.array(serie),
    actividades: z.array(actividad), comidas: z.array(comida), comidasGuardadas: z.array(guardada),
    mediciones: z.array(medicion), metas: z.array(meta),
  }),
}).superRefine((r, ctx) => {
  const { ejercicios, sesiones, series, diasRutina } = r.datos;
  const conEj = new Set(ejercicios.map((e) => e.id));
  const conSes = new Set(sesiones.map((s) => s.id));
  const usados = [...series, ...diasRutina.flatMap((d) => d.ejercicios), ...sesiones.flatMap((s) => s.plan)];
  if (usados.some((u) => !conEj.has(u.ejercicioId))) ctx.addIssue({ code: 'custom', message: 'falta un ejercicio que usan otros datos', path: ['datos', 'ejercicios'] });
  if (series.some((s) => !conSes.has(s.sesionId))) ctx.addIssue({ code: 'custom', message: 'falta un entrenamiento que usan las series', path: ['datos', 'sesiones'] });
  for (const [tabla, filas] of Object.entries(r.datos)) {
    if (new Set(filas.map((f) => f.id)).size !== filas.length) ctx.addIssue({ code: 'custom', message: 'hay registros repetidos', path: ['datos', tabla] });
  }
});
export type Respaldo = z.infer<typeof esquema>;

const TABLAS = [
  'ejercicios', 'diasRutina', 'sesiones', 'series', 'actividades', 'comidas', 'comidasGuardadas', 'mediciones', 'metas',
] as const;

export async function crearRespaldo(db: BaseDatos): Promise<Respaldo> {
  return db.transaction('r', db.tables, async () => {
    const datos = Object.fromEntries(await Promise.all(TABLAS.map(async (t) => [t, await db.table(t).toArray()] as const)));
    const c = await db.ajustes.get('config');
    return {
      app: 'progreso-muscular', tipo: 'respaldo', version: 1, exportado: new Date().toISOString(),
      ...(c ? { config: c.valor as Respaldo['config'] } : {}), datos: datos as Respaldo['datos'],
    };
  });
}

function leerJson(texto: string): unknown {
  try { return JSON.parse(texto); } catch { throw new Error('El archivo no es un JSON válido o está incompleto.'); }
}
const explicar = (e: z.ZodError) => {
  const i = e.issues[0]!;
  return `${i.path.join('.') || 'archivo'}: ${i.message}`;
};

/** Valida sin tocar la base. Lanza un Error con el motivo si el archivo no sirve. */
export function leerRespaldo(texto: string): Respaldo {
  const crudo = leerJson(texto);
  if ((crudo as { tipo?: unknown } | null)?.tipo === 'fotos') throw new Error('Este archivo es un respaldo de fotos. Impórtalo desde la sección de fotos.');
  const r = esquema.safeParse(crudo);
  if (!r.success) throw new Error(`El respaldo no es válido. ${explicar(r.error)}`);
  return r.data;
}

/** Reemplaza todo menos las fotos. Si algo falla, la transacción deja los datos como estaban. */
export async function restaurar(db: BaseDatos, r: Respaldo) {
  await db.transaction('rw', db.tables, async () => {
    for (const t of TABLAS) {
      await db.table(t).clear();
      await db.table(t).bulkAdd(r.datos[t] as unknown[]);
    }
    await db.ajustes.clear();
    if (r.config) await db.ajustes.put({ clave: 'config', valor: r.config });
    const cuando = new Date(r.exportado);
    if (!Number.isNaN(cuando.getTime())) await db.ajustes.put({ clave: 'ultimoRespaldo', valor: fechaLocal(cuando) });
  });
}

/** Borra todo, fotos incluidas, y deja la rutina de ejemplo. */
export async function borrarTodo(db: BaseDatos) {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
    await db.cargarRutinaInicial();
  });
}

// --- Fotos: archivo aparte, porque pesan mucho más ---

const esquemaFotos = z.object({
  app: z.literal('progreso-muscular'), tipo: z.literal('fotos'), version: z.literal(1),
  fotos: z.array(z.object({ id, fecha, pose: z.enum(['frente', 'lado', 'espalda']), mime: z.string().startsWith('image/'), base64: z.base64() })),
});

async function aBase64(b: Blob) {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function crearRespaldoFotos(db: BaseDatos): Promise<Blob> {
  // Se arma por partes para no juntar todas las fotos en un solo texto.
  const partes: BlobPart[] = ['{"app":"progreso-muscular","tipo":"fotos","version":1,"fotos":['];
  const ids = await db.fotos.toCollection().primaryKeys();
  for (const [i, clave] of ids.entries()) {
    const f = await db.fotos.get(clave);
    if (!f) continue;
    const { imagen, ...resto } = f;
    partes.push((i ? ',' : '') + JSON.stringify({ ...resto, mime: imagen.type, base64: await aBase64(imagen) }));
  }
  partes.push(']}');
  return new Blob(partes, { type: 'application/json' });
}

/** Añade las fotos del archivo; las que ya existen no se duplican. */
export async function restaurarFotos(db: BaseDatos, texto: string): Promise<number> {
  const r = esquemaFotos.safeParse(leerJson(texto));
  if (!r.success) throw new Error(`El respaldo de fotos no es válido. ${explicar(r.error)}`);
  const fotos: Foto[] = r.data.fotos.map(({ base64, mime, ...f }) => ({
    ...f, imagen: new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: mime }),
  }));
  await db.fotos.bulkPut(fotos);
  return fotos.length;
}
