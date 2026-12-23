import { describe, expect, it } from 'vitest';
import { CONFIG_INICIAL } from './config';
import { sumarDias } from './fechas';
import { estancado, fuerzaPorSesion, unRM } from './fuerza';
import { leerNumero } from './numeros';
import { kcalNoCuadra, metaEn, porDia, promedio, reescalar } from './nutricion';
import { ajusteSugerido, gasto, pesoSuavizado, ritmo, vTaper } from './peso';
import { minutosEstimados, sugerir } from './progresion';
import { resumenMensual } from './resumen';
import type { Comida, Ejercicio, Item, Serie } from './tipos';
import { volumen } from './volumen';

const s = (pesoKg: number, reps: number, rir = 2, calentamiento = false) => ({ pesoKg, reps, rir, calentamiento });
const plan = { series: 3, repsMin: 6, repsMax: 10, rirObjetivo: 2 };
const serie = (x: Partial<Serie>): Serie => ({ id: '', sesionId: 's', ejercicioId: 'e', fecha: '2026-12-01', orden: 1, pesoKg: 60, reps: 8, rir: 2, calentamiento: false, ...x });

describe('progresión', () => {
  it('sube al llegar al tope con el RIR objetivo', () => {
    expect(sugerir(plan, 2.5, [s(20, 10, 5, true), s(60, 10), s(60, 10), s(60, 11, 3)]))
      .toEqual({ tipo: 'subir', series: Array(3).fill({ pesoKg: 62.5, reps: 6 }) });
  });
  it('no sube si el RIR fue menor al objetivo, y no pasa de repsMax', () => {
    expect(sugerir(plan, 2.5, [s(60, 10), s(60, 10), s(60, 10, 1)]))
      .toEqual({ tipo: 'repetir', series: Array(3).fill({ pesoKg: 60, reps: 10 }) });
  });
  it('no sube con series incompletas', () => {
    expect(sugerir(plan, 2.5, [s(60, 10), s(60, 10)]).tipo).toBe('repetir');
  });
  it('busca una repetición más por serie', () => {
    expect(sugerir(plan, 2.5, [s(60, 9), s(60, 8), s(60, 7)]).series.map((x) => x.reps)).toEqual([10, 9, 8]);
  });
  it('primera sesión: sin peso sugerido', () => {
    expect(sugerir(plan, 2.5, [])).toEqual({ tipo: 'primera', series: Array(3).fill({ pesoKg: undefined, reps: 6 }) });
    expect(sugerir(plan, 2.5, [s(20, 10, 5, true)]).tipo).toBe('primera');
  });
  it('estima la duración del día', () => {
    expect(minutosEstimados([{ series: 3, descansoSeg: 120 }, { series: 3, descansoSeg: 60 }])).toBe(15); // 13 min
  });
  it('sin incremento sigue sumando repeticiones', () => {
    expect(sugerir(plan, 0, [s(0, 10), s(0, 10), s(0, 10)]).series[0]).toEqual({ pesoKg: 0, reps: 11 });
  });
});

describe('fuerza', () => {
  it('calcula el 1RM con reps + RIR', () => { expect(unRM(s(60, 8, 2))).toBeCloseTo(80); });
  it('descarta más de 12 reps, calentamiento y sin peso', () => {
    expect([unRM(s(60, 13)), unRM(s(60, 8, 2, true)), unRM(s(0, 8))]).toEqual([undefined, undefined, undefined]);
  });
  it('toma la mejor serie de cada sesión', () => {
    const p = fuerzaPorSesion([serie({ sesionId: 'b', fecha: '2026-12-03' }), serie({ sesionId: 'a' }), serie({ sesionId: 'a', reps: 10 })]);
    expect(p.map((x) => x.sesionId)).toEqual(['a', 'b']);
    expect(p[0]!.rm).toBeCloseTo(84);
  });
  it('avisa tras 3 sesiones sin mejorar', () => {
    const r = (...n: number[]) => n.map((rm) => ({ rm }));
    expect(estancado(r(80, 80, 79, 80))).toBe(true);
    expect(estancado(r(80, 80, 79, 81))).toBe(false);
    expect(estancado(r(80, 80, 80))).toBe(false);
  });
});

it('volumen: factor por músculo, sin calentamiento ni RIR alto', () => {
  const e: Ejercicio = { id: 'e', nombre: 'Press', musculos: [{ musculo: 'pecho', factor: 1 }, { musculo: 'triceps', factor: 0.5 }], carga: 'externa', incrementoKg: 2.5, archivado: false };
  const v = volumen([serie({}), serie({ rir: 4 }), serie({ rir: 0 }), serie({ rir: 5 }), serie({ calentamiento: true })], [e]);
  expect([v.pecho, v.triceps, v.espalda]).toEqual([3, 1.5, 0]);
});

describe('peso', () => {
  // 28 días: sube 0,05 kg por día desde 70
  const dias = Array.from({ length: 28 }, (_, i) => ({ fecha: sumarDias('2026-12-01', i), pesoKg: 70 + i * 0.05 }));
  it('exige 3 mediciones en 7 días', () => {
    expect(pesoSuavizado(dias.slice(0, 2), '2026-12-02')).toBeUndefined();
    expect(pesoSuavizado(dias.slice(0, 3), '2026-12-03')).toBeCloseTo(70.05);
    expect(pesoSuavizado(dias.slice(0, 3), '2026-12-20')).toBeUndefined();
  });
  it('ritmo semanal en % (0,35 kg sobre 70,15)', () => {
    expect(ritmo(dias, '2026-12-14')).toBeCloseTo((0.35 / 70.15) * 100);
  });
  it('gasto: 2800 kcal y +0,7 kg en 14 días = 2415', () => {
    const comida = Array.from({ length: 14 }, (_, i) => ({ fecha: sumarDias('2026-12-15', i), kcal: 2800, prot: 0, carb: 0, grasa: 0 }));
    expect(gasto(dias, comida, '2026-12-28')!.kcal).toBeCloseTo(2415);
    expect(gasto(dias, comida.slice(2), '2026-12-28')!.kcal).toBeCloseTo(2415); // 12 de 14
    expect(gasto(dias, comida.slice(3), '2026-12-28')).toBeUndefined(); // 11 de 14 < 80 %
  });
  it('sugiere calorías solo tras dos semanas fuera del rango', () => {
    const plano = dias.map((d) => ({ ...d, pesoKg: 70 }));
    expect(ajusteSugerido(plano, '2026-12-28', CONFIG_INICIAL)).toBe(150);
    expect(ajusteSugerido(dias.map((d, i) => ({ ...d, pesoKg: 70 + i * 0.1 })), '2026-12-28', CONFIG_INICIAL)).toBe(-150);
    expect(ajusteSugerido(plano, '2026-12-28', CONFIG_INICIAL, '2026-12-20')).toBeUndefined();
    expect(ajusteSugerido(plano.slice(0, 10), '2026-12-10', CONFIG_INICIAL)).toBeUndefined();
  });
  it('V-taper', () => {
    expect(vTaper({ hombrosCm: 120, cinturaCm: 80 })).toBe(1.5);
    expect(vTaper({ hombrosCm: 120 })).toBeUndefined();
  });
});

describe('nutrición', () => {
  const arroz: Item = { nombre: 'Arroz', g: 150, kcal: 195, prot: 4, carb: 42, grasa: 0.5 };
  const comida = (fecha: string, items: Item[]): Comida => ({ id: '', fecha, hora: '12:00', nombre: '', items, origen: 'manual' });
  it('reescala en proporción', () => {
    expect(reescalar(arroz, 300)).toEqual({ nombre: 'Arroz', g: 300, kcal: 390, prot: 8, carb: 84, grasa: 1 });
  });
  it('avisa si las kcal difieren más de 20 %', () => {
    expect(kcalNoCuadra(arroz)).toBe(false);
    expect(kcalNoCuadra({ ...arroz, kcal: 300 })).toBe(true);
    expect(kcalNoCuadra({ kcal: 120, prot: 25, carb: 0, grasa: 0 })).toBe(false); // justo 20 %
  });
  it('los días vacíos no entran en el promedio', () => {
    const d = porDia([comida('2026-12-01', [arroz]), comida('2026-12-01', [arroz]), comida('2026-12-02', []), comida('2026-12-05', [arroz])]);
    expect(d.map((x) => x.fecha)).toEqual(['2026-12-01', '2026-12-05']);
    expect(promedio(d)).toMatchObject({ dias: 2, kcal: 292.5 });
    expect(promedio([])).toBeUndefined();
  });
  it('usa la meta vigente en cada fecha', () => {
    const m = [{ id: 'b', desde: '2026-12-10', kcal: 3000, protG: 140 }, { id: 'a', desde: '2026-12-01', kcal: 2800, protG: 130 }];
    expect([metaEn(m, '2026-11-30')?.id, metaEn(m, '2026-12-09')?.id, metaEn(m, '2026-12-10')?.id]).toEqual([undefined, 'a', 'b']);
  });
});

it('lee números con coma', () => {
  expect(['62,5', '62.5', '', 'abc', '5kg'].map(leerNumero)).toEqual([62.5, 62.5, undefined, undefined, undefined]);
});

it('resumen mensual: filtra el mes y no inventa datos', () => {
  const e: Ejercicio = { id: 'e', nombre: 'Press', musculos: [{ musculo: 'pecho', factor: 1 }], carga: 'externa', incrementoKg: 2.5, archivado: false };
  const r = resumenMensual('2026-11', {
    ejercicios: [e], comidas: [], actividades: [{ id: '', fecha: '2026-11-05', tipo: 'futbol', minutos: 60, intensidad: 3 }],
    sesiones: [], mediciones: [{ id: '', fecha: '2026-11-02', pesoKg: 70 }, { id: '', fecha: '2026-12-02', pesoKg: 99 }],
    series: [serie({ fecha: '2026-11-01' }), serie({ sesionId: 't', fecha: '2026-11-20', reps: 10 }), serie({ sesionId: 'u', fecha: '2026-12-01', pesoKg: 500 })],
  }, '2026-12-22');
  expect(r).toContain('2026-11-01 a 2026-11-30 (30 días)');
  expect(r).toContain('| Press | 80 | 84 | +4 | no |');
  expect(r).toContain('Fútbol: 1 vez, 60 min');
  expect(r).toContain('## Comida\n\nSin datos.');
  expect(r).not.toContain('99');
});
