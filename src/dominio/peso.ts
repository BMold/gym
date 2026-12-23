import type { Config } from './config';
import { sumarDias, type FechaLocal } from './fechas';
import { media } from './numeros';
import type { DiaComida } from './nutricion';
import type { Medicion } from './tipos';

type Peso = Pick<Medicion, 'fecha' | 'pesoKg'>;

/** Media de los últimos 7 días, incluida la fecha. Exige al menos 3 mediciones. */
export function pesoSuavizado(mediciones: Peso[], fecha: FechaLocal): number | undefined {
  const desde = sumarDias(fecha, -6);
  const pesos = mediciones.flatMap((m) => (m.pesoKg !== undefined && m.fecha >= desde && m.fecha <= fecha ? [m.pesoKg] : []));
  return pesos.length >= 3 ? media(pesos) : undefined;
}

/** Cambio semanal del peso suavizado, en % del peso. */
export function ritmo(mediciones: Peso[], fecha: FechaLocal): number | undefined {
  const ahora = pesoSuavizado(mediciones, fecha);
  const antes = pesoSuavizado(mediciones, sumarDias(fecha, -7));
  return ahora === undefined || antes === undefined ? undefined : ((ahora - antes) / antes) * 100;
}

export interface Gasto { kcal: number; cambioKg: number; diasConComida: number }

/**
 * Gasto diario estimado en los 14 días que terminan en `fin`.
 * Conviene que `fin` sea ayer: el día de hoy aún no está completo.
 */
export function gasto(mediciones: Peso[], comida: DiaComida[], fin: FechaLocal, dias = 14): Gasto | undefined {
  const inicio = sumarDias(fin, -dias);
  const pesoIni = pesoSuavizado(mediciones, inicio);
  const pesoFin = pesoSuavizado(mediciones, fin);
  const conDatos = comida.filter((d) => d.fecha > inicio && d.fecha <= fin);
  if (pesoIni === undefined || pesoFin === undefined || conDatos.length < dias * 0.8) return undefined;
  const cambioKg = pesoFin - pesoIni;
  return {
    kcal: media(conDatos.map((d) => d.kcal)) - (cambioKg * 7700) / dias,
    cambioKg, diasConComida: conDatos.length,
  };
}

/** Sugerencia de ±kcal si el ritmo lleva dos semanas seguidas fuera del rango, hacia el mismo lado. */
export function ajusteSugerido(mediciones: Peso[], hoy: FechaLocal, c: Config, metaDesde?: FechaLocal): number | undefined {
  // Tras cambiar la meta se espera a que el peso refleje el cambio.
  if (metaDesde && metaDesde > sumarDias(hoy, -14)) return undefined;
  const semanas = [ritmo(mediciones, hoy), ritmo(mediciones, sumarDias(hoy, -7))];
  if (semanas.every((r) => r !== undefined && r < c.ritmoMin)) return c.ajusteKcal;
  if (semanas.every((r) => r !== undefined && r > c.ritmoMax)) return -c.ajusteKcal;
  return undefined;
}

export const vTaper = (m: Pick<Medicion, 'hombrosCm' | 'cinturaCm'>) =>
  m.hombrosCm && m.cinturaCm ? m.hombrosCm / m.cinturaCm : undefined;
