import type { FechaLocal } from './fechas';
import { media, redondear } from './numeros';
import type { Comida, Item, Meta } from './tipos';

export interface Totales { kcal: number; prot: number; carb: number; grasa: number }

export function sumar(items: Item[]): Totales {
  const t = { kcal: 0, prot: 0, carb: 0, grasa: 0 };
  for (const i of items) { t.kcal += i.kcal; t.prot += i.prot; t.carb += i.carb; t.grasa += i.grasa; }
  return t;
}

export const totalDe = (comidas: Pick<Comida, 'items'>[]) => sumar(comidas.flatMap((c) => c.items));

/** Cambia los gramos y reescala los macros. Se parte siempre del item original para no acumular redondeos. */
export function reescalar(original: Item, g: number): Item {
  if (original.g <= 0) return { ...original, g };
  const f = g / original.g;
  return {
    ...original, g,
    kcal: redondear(original.kcal * f), prot: redondear(original.prot * f, 1),
    carb: redondear(original.carb * f, 1), grasa: redondear(original.grasa * f, 1),
  };
}

export const kcalDeMacros = (t: Pick<Totales, 'prot' | 'carb' | 'grasa'>) => 4 * t.prot + 4 * t.carb + 9 * t.grasa;

/** Las kcal difieren más de 20 % de las que dan los macros. */
export function kcalNoCuadra(t: Totales): boolean {
  const esperado = kcalDeMacros(t);
  return Math.abs(t.kcal - esperado) > esperado * 0.2 + 1e-9;
}

export interface DiaComida extends Totales { fecha: FechaLocal }

/** Un total por día con registro. Los días sin comida no aparecen: son "sin datos", no 0 kcal. */
export function porDia(comidas: Comida[]): DiaComida[] {
  const dias = new Map<FechaLocal, Item[]>();
  for (const c of comidas) if (c.items.length) dias.set(c.fecha, [...(dias.get(c.fecha) ?? []), ...c.items]);
  return [...dias].map(([fecha, items]) => ({ fecha, ...sumar(items) })).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function promedio(dias: DiaComida[]): (Totales & { dias: number }) | undefined {
  if (!dias.length) return undefined;
  return {
    dias: dias.length, kcal: media(dias.map((d) => d.kcal)), prot: media(dias.map((d) => d.prot)),
    carb: media(dias.map((d) => d.carb)), grasa: media(dias.map((d) => d.grasa)),
  };
}

/** Meta vigente en una fecha: la más reciente que ya empezó. */
export function metaEn(metas: Meta[], fecha: FechaLocal): Meta | undefined {
  return metas.filter((m) => m.desde <= fecha).sort((a, b) => a.desde.localeCompare(b.desde)).at(-1);
}
