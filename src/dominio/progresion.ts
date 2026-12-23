import type { EjercicioDeRutina, Serie } from './tipos';

type SerieBase = Pick<Serie, 'pesoKg' | 'reps' | 'rir' | 'calentamiento'>;
export interface SerieSugerida { pesoKg: number | undefined; reps: number }
export interface Sugerencia {
  tipo: 'primera' | 'subir' | 'repetir';
  series: SerieSugerida[];
}

/**
 * Sube el peso solo si se hicieron todas las series previstas y todas llegaron a
 * repsMax con el RIR objetivo. Si no, mismo peso y una repetición más.
 */
export function sugerir(
  plan: Pick<EjercicioDeRutina, 'series' | 'repsMin' | 'repsMax' | 'rirObjetivo'>,
  incrementoKg: number,
  anteriores: SerieBase[],
): Sugerencia {
  const previas = anteriores.filter((s) => !s.calentamiento);
  const ultima = previas.at(-1);
  if (!ultima) {
    return { tipo: 'primera', series: Array.from({ length: plan.series }, () => ({ pesoKg: undefined, reps: plan.repsMin })) };
  }
  const tope = previas.length >= plan.series
    && previas.every((s) => s.reps >= plan.repsMax && s.rir >= plan.rirObjetivo);
  const subir = tope && incrementoKg > 0;
  const series = Array.from({ length: plan.series }, (_, i) => {
    const s = previas[i] ?? ultima;
    if (subir) return { pesoKg: s.pesoKg + incrementoKg, reps: plan.repsMin };
    // Sin incremento posible (p. ej. flexiones), al llegar al tope se siguen sumando repeticiones.
    return { pesoKg: s.pesoKg, reps: tope ? s.reps + 1 : Math.min(s.reps + 1, plan.repsMax) };
  });
  return { tipo: subir ? 'subir' : 'repetir', series };
}
