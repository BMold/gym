import type { Ejercicio, Musculo, Serie } from './tipos';

export const MUSCULOS: Record<Musculo, string> = {
  pecho: 'Pecho', espalda: 'Espalda', hombro_lateral: 'Hombro lateral', hombro_frontal: 'Hombro frontal',
  hombro_posterior: 'Hombro posterior', biceps: 'Bíceps', triceps: 'Tríceps', cuadriceps: 'Cuádriceps',
  isquios: 'Isquios', gluteo: 'Glúteo', pantorrilla: 'Pantorrilla', core: 'Core',
};
export const LISTA_MUSCULOS = Object.keys(MUSCULOS) as Musculo[];

export const esEfectiva = (s: Pick<Serie, 'rir' | 'calentamiento' | 'reps'>) =>
  !s.calentamiento && s.reps > 0 && s.rir >= 0 && s.rir <= 4;

/** Series efectivas por músculo. Quien llama filtra las series por semana. */
export function volumen(series: Serie[], ejercicios: Ejercicio[]): Record<Musculo, number> {
  const total = Object.fromEntries(LISTA_MUSCULOS.map((m) => [m, 0])) as Record<Musculo, number>;
  const porId = new Map(ejercicios.map((e) => [e.id, e]));
  for (const s of series) {
    if (!esEfectiva(s)) continue;
    for (const { musculo, factor } of porId.get(s.ejercicioId)?.musculos ?? []) total[musculo] += factor;
  }
  return total;
}
