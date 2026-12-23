import { describe, expect, it } from 'vitest';
import { leerComida, leerEntrenamiento } from './extractor';

const arroz = { nombre: 'Arroz', g: 150, kcal: 195, prot: 4, carb: 42, grasa: 0.5 };
const base = { version: 1, tipo: 'comida', nombre: 'Almuerzo', items: [arroz], confianza: 'media' };
const json = JSON.stringify(base);
const error = (t: string) => { const r = leerComida(t); return r.ok ? 'OK' : r.error; };
const con = (cambios: object) => JSON.stringify({ ...base, items: [{ ...arroz, ...cambios }] });

describe('extractor de comida', () => {
  it('JSON limpio', () => { expect(leerComida(json)).toEqual({ ok: true, datos: base }); });
  it('con texto y llaves alrededor', () => {
    expect(leerComida(`Aquí va {estimado}:\n\`\`\`json\n${JSON.stringify(base, null, 2)}\n\`\`\`\n¡Provecho! {}`)).toEqual({ ok: true, datos: base });
  });
  it('llaves y comillas dentro de un texto', () => {
    expect(leerComida(con({ nombre: 'Arroz "rico" }' })).ok).toBe(true);
  });
  it('comillas tipográficas', () => { expect(leerComida(json.replace(/"/g, '”')).ok).toBe(true); });
  it('cortado', () => { expect(error(json.slice(0, -30))).toContain('cortado'); });
  it('sin JSON', () => { expect(error('No veo la foto')).toContain('No encontré'); expect(error(' ')).toContain('No hay texto'); });
  it('números como texto', () => {
    const r = leerComida(con({ g: '150', grasa: '0,5' }));
    expect(r.ok && r.datos.items[0]).toEqual(arroz);
    expect(error(con({ g: '150 g' }))).toBe('Alimento 1, g: debe ser un número.');
  });
  it('campos faltantes: dice cuál', () => {
    expect(error(con({ kcal: undefined }))).toBe('Alimento 1, kcal: falta.');
    expect(error(con({ kcal: null }))).toBe('Alimento 1, kcal: falta.');
    expect(error(JSON.stringify({ ...base, items: [] }))).toContain('vacía');
  });
  it('rechaza negativos', () => { expect(error(con({ prot: -1 }))).toBe('Alimento 1, prot: no puede ser negativo.'); });
  it('rechaza otro tipo', () => { expect(error('{"version":1,"tipo":"entrenamiento","series":[]}')).toContain('entrenamiento'); });
  it('ignora una confianza sin elegir', () => {
    const r = leerComida(JSON.stringify({ ...base, confianza: 'baja|media|alta' }));
    expect(r.ok && r.datos.confianza).toBeUndefined();
  });
});

it('entrenamiento: conserva el RIR vacío y lo no reconocido', () => {
  const r = leerEntrenamiento('{"version":1,"tipo":"entrenamiento","series":[{"ejercicio":"Hack squat","pesoKg":"80","reps":8,"rir":null},{"ejercicio":"Hack squat","pesoKg":80,"reps":8,"rir":"1"}],"sin_reconocer":["zancadas"]}');
  expect(r.ok && r.datos.series.map((s) => s.rir)).toEqual([null, 1]);
  expect(r.ok && r.datos.sin_reconocer).toEqual(['zancadas']);
  const malo = leerEntrenamiento('{"version":1,"tipo":"entrenamiento","series":[{"ejercicio":"X","pesoKg":80,"reps":0,"rir":-1}]}');
  expect(malo.ok).toBe(false);
});
