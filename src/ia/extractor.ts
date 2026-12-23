import { z } from 'zod';

export type Resultado<T> = { ok: true; datos: T } | { ok: false; error: string };

/** Fin (exclusivo) del objeto que empieza en `desde`, o -1 si está cortado. Ignora llaves dentro de textos. */
function finDeObjeto(t: string, desde: number): number {
  let nivel = 0;
  let enTexto = false;
  for (let i = desde; i < t.length; i++) {
    const c = t[i];
    if (enTexto) {
      if (c === '\\') i++;
      else if (c === '"') enTexto = false;
    } else if (c === '"') enTexto = true;
    else if (c === '{') nivel++;
    else if (c === '}' && --nivel === 0) return i + 1;
  }
  return -1;
}

/** Busca el primer objeto JSON con "tipo", con o sin texto y bloques ``` alrededor. */
export function extraerJson(texto: string): Resultado<Record<string, unknown>> {
  if (!texto.trim()) return { ok: false, error: 'No hay texto. Pega la respuesta de Claude.' };
  // Algunos teclados cambian las comillas rectas por tipográficas.
  for (const t of [texto, texto.replace(/[“”]/g, '"')]) {
    for (let i = t.indexOf('{'); i !== -1; i = t.indexOf('{', i + 1)) {
      const fin = finDeObjeto(t, i);
      if (fin === -1) continue;
      try {
        const v: unknown = JSON.parse(t.slice(i, fin));
        if (v && typeof v === 'object' && 'tipo' in v) return { ok: true, datos: v as Record<string, unknown> };
      } catch { /* no era JSON: se prueba con la siguiente llave */ }
    }
  }
  const inicio = texto.indexOf('{');
  if (inicio === -1) return { ok: false, error: 'No encontré ningún JSON en el texto.' };
  if (finDeObjeto(texto, inicio) === -1) return { ok: false, error: 'El JSON está cortado. Copia la respuesta completa.' };
  return { ok: false, error: 'El JSON tiene un error de escritura o le falta el campo "tipo".' };
}

// "12,5" y "12.5" se aceptan; "120 g" no, para no adivinar unidades.
const aNumero = (v: unknown) =>
  typeof v === 'string' && /^-?\d+([.,]\d+)?$/.test(v.trim()) ? Number(v.trim().replace(',', '.')) : v;
const numero = z.preprocess(aNumero, z.number({
  error: (i) => (i.input === undefined || i.input === null ? 'falta' : 'debe ser un número'),
}).min(0, 'no puede ser negativo'));
const texto = z.string({ error: (i) => (i.input === undefined ? 'falta' : 'debe ser un texto') }).trim().min(1, 'está vacío');

const comida = z.object({
  version: z.literal(1, 'debe ser 1'),
  tipo: z.literal('comida'),
  nombre: z.string({ error: 'falta' }),
  items: z.array(z.object({ nombre: texto, g: numero, kcal: numero, prot: numero, carb: numero, grasa: numero }), 'falta la lista de alimentos')
    .min(1, 'la lista está vacía'),
  confianza: z.enum(['baja', 'media', 'alta']).optional().catch(undefined),
});
const entrenamiento = z.object({
  version: z.literal(1, 'debe ser 1'),
  tipo: z.literal('entrenamiento'),
  series: z.array(z.object({
    ejercicio: texto, pesoKg: numero, reps: numero.refine((n) => Number.isInteger(n) && n > 0, 'debe ser un entero mayor que 0'),
    rir: z.preprocess((v) => v ?? null, z.union([z.null(), numero], 'debe ser un número o null')),
  }), 'falta la lista de series').min(1, 'la lista está vacía'),
  sin_reconocer: z.array(z.unknown()).optional().transform((x) => (x ?? []).map((v) => (typeof v === 'string' ? v : JSON.stringify(v)))),
});
export type ComidaIA = z.infer<typeof comida>;
export type EntrenamientoIA = z.infer<typeof entrenamiento>;

function donde(ruta: PropertyKey[]): string {
  const [lista, i, campo] = ruta;
  if (typeof i !== 'number') return String(lista ?? 'JSON');
  return `${lista === 'series' ? 'Serie' : 'Alimento'} ${i + 1}${campo === undefined ? '' : `, ${String(campo)}`}`;
}

function validar<T>(esquema: z.ZodType<T>, tipo: string, t: string): Resultado<T> {
  const j = extraerJson(t);
  if (!j.ok) return j;
  if (j.datos.tipo !== tipo) return { ok: false, error: `El JSON es de tipo "${String(j.datos.tipo)}" y aquí se espera "${tipo}".` };
  const r = esquema.safeParse(j.datos);
  if (r.success) return { ok: true, datos: r.data };
  const errores = r.error.issues.map((e) => `${donde(e.path)}: ${e.message}.`);
  return { ok: false, error: errores.slice(0, 4).join('\n') + (errores.length > 4 ? `\nY ${errores.length - 4} errores más.` : '') };
}

export const leerComida = (t: string): Resultado<ComidaIA> => validar(comida, 'comida', t);
export const leerEntrenamiento = (t: string): Resultado<EntrenamientoIA> => validar(entrenamiento, 'entrenamiento', t);
