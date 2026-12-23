import { aDate, sumarDias, type FechaLocal } from './fechas';
import { estancado, fuerzaPorSesion } from './fuerza';
import { conSigno, formato } from './numeros';
import { porDia, promedio } from './nutricion';
import { gasto, vTaper } from './peso';
import type { Actividad, Comida, Ejercicio, Medicion, Serie, Sesion } from './tipos';
import { LISTA_MUSCULOS, MUSCULOS, volumen } from './volumen';

export interface DatosResumen {
  sesiones: Sesion[]; series: Serie[]; ejercicios: Ejercicio[];
  comidas: Comida[]; mediciones: Medicion[]; actividades: Actividad[];
}

const PEDIDO = `Analiza este mes. Dime qué progresa, qué está estancado y los 3 cambios con más impacto.
Distingue lo que muestran los datos de lo que supones, y avisa si faltan datos.`;

const MEDIDAS = [
  ['pesoKg', 'Peso', 'kg'], ['cinturaCm', 'Cintura', 'cm'], ['hombrosCm', 'Hombros', 'cm'],
  ['pechoCm', 'Pecho', 'cm'], ['brazoCm', 'Brazo', 'cm'], ['musloCm', 'Muslo', 'cm'],
] as const;

/** Resumen en Markdown de un mes ("2026-12"). Recibe todo el historial y filtra. */
export function resumenMensual(mes: string, d: DatosResumen, hoy: FechaLocal): string {
  const ini = `${mes}-01`;
  const siguiente = aDate(ini);
  siguiente.setMonth(siguiente.getMonth() + 1);
  const finMes = sumarDias(`${siguiente.getFullYear()}-${String(siguiente.getMonth() + 1).padStart(2, '0')}-01`, -1);
  const fin = finMes < hoy ? finMes : hoy;
  const dias = Math.round((aDate(fin).getTime() - aDate(ini).getTime()) / 86_400_000) + 1;
  const en = <T extends { fecha: FechaLocal }>(xs: T[]) => xs.filter((x) => x.fecha >= ini && x.fecha <= fin);

  const sesiones = en(d.sesiones);
  const series = en(d.series);
  const l: string[] = [`# Resumen de ${mes}`, '', `Periodo: ${ini} a ${fin} (${dias} días). Entrenamientos: ${sesiones.length}.`, ''];

  l.push('## Ejercicios (1RM estimado, kg)', '');
  const filas: string[] = [];
  for (const e of d.ejercicios) {
    const delMes = series.filter((s) => s.ejercicioId === e.id);
    if (!delMes.length) continue;
    const puntos = fuerzaPorSesion(d.series.filter((s) => s.ejercicioId === e.id && s.fecha <= fin));
    const p = puntos.filter((x) => x.fecha >= ini);
    const a = p[0];
    const b = p.at(-1);
    const maxReps = Math.max(...delMes.map((s) => s.reps));
    filas.push(a && b
      ? `| ${e.nombre} | ${formato(a.rm)} | ${formato(b.rm)} | ${conSigno(b.rm - a.rm)} | ${estancado(puntos) ? 'sí' : 'no'} |`
      : `| ${e.nombre} | sin 1RM | máx. ${maxReps} reps | | |`);
  }
  if (filas.length) l.push('| Ejercicio | Inicio | Fin | Cambio | Estancado |', '|---|---|---|---|---|', ...filas);
  else l.push('Sin datos.');

  l.push('', '## Volumen (series efectivas por semana, promedio)', '');
  if (series.length) {
    const v = volumen(series, d.ejercicios);
    for (const m of LISTA_MUSCULOS) l.push(`- ${MUSCULOS[m]}: ${formato((v[m] * 7) / dias)}`);
  } else l.push('Sin datos.');

  l.push('', '## Peso y medidas', '');
  const med = en(d.mediciones).sort((a, b) => a.fecha.localeCompare(b.fecha));
  let hay = false;
  for (const [campo, nombre, unidad] of MEDIDAS) {
    const v = med.flatMap((m) => (m[campo] === undefined ? [] : [m[campo]]));
    if (!v.length) continue;
    hay = true;
    l.push(`- ${nombre}: ${formato(v[0]!)} → ${formato(v.at(-1)!)} ${unidad} (${conSigno(v.at(-1)! - v[0]!)}; ${v.length} mediciones)`);
  }
  const taper = med.map(vTaper).filter((x) => x !== undefined).at(-1);
  if (taper) l.push(`- Hombros / cintura: ${formato(taper, 2)}`);
  if (!hay) l.push('Sin datos.');

  l.push('', '## Comida', '');
  const porDias = porDia(d.comidas);
  const prom = promedio(en(porDias));
  if (prom) {
    l.push(`- Días con datos: ${prom.dias} de ${dias}`, `- Promedio: ${formato(prom.kcal, 0)} kcal, ${formato(prom.prot, 0)} g proteína, ${formato(prom.carb, 0)} g carbohidratos, ${formato(prom.grasa, 0)} g grasa`);
    const g = gasto(d.mediciones, porDias, fin === hoy ? sumarDias(hoy, -1) : fin);
    if (g) l.push(`- Gasto estimado (últimos 14 días): ${formato(g.kcal, 0)} kcal/día`);
  } else l.push('Sin datos.');

  l.push('', '## Fútbol y otras actividades', '');
  const act = en(d.actividades);
  for (const [tipo, nombre] of [['futbol', 'Fútbol'], ['otro', 'Otras']] as const) {
    const x = act.filter((a) => a.tipo === tipo);
    if (x.length) l.push(`- ${nombre}: ${x.length} ${x.length === 1 ? 'vez' : 'veces'}, ${x.reduce((s, a) => s + a.minutos, 0)} min, intensidad media ${formato(x.reduce((s, a) => s + a.intensidad, 0) / x.length)} de 3`);
  }
  if (!act.length) l.push('Sin datos.');

  return [...l, '', '---', '', PEDIDO].join('\n');
}
