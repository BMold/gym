import type { FechaLocal } from './fechas';
import type { Serie } from './tipos';

/** 1RM estimado, o undefined si la serie no sirve. Un ejercicio corporal sin lastre tiene pesoKg 0 y queda fuera. */
export function unRM(s: Pick<Serie, 'pesoKg' | 'reps' | 'rir' | 'calentamiento'>): number | undefined {
  if (s.calentamiento || s.reps < 1 || s.reps > 12 || s.pesoKg <= 0) return undefined;
  return s.pesoKg * (1 + (s.reps + s.rir) / 30);
}

export interface PuntoFuerza { sesionId: string; fecha: FechaLocal; rm: number }

/** Mejor 1RM de cada sesión, en orden cronológico. Las series deben ser de un solo ejercicio. */
export function fuerzaPorSesion(series: Serie[]): PuntoFuerza[] {
  const mejor = new Map<string, PuntoFuerza>();
  for (const s of series) {
    const rm = unRM(s);
    if (rm === undefined) continue;
    const previo = mejor.get(s.sesionId);
    if (!previo || rm > previo.rm) mejor.set(s.sesionId, { sesionId: s.sesionId, fecha: s.fecha, rm });
  }
  return [...mejor.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Tres sesiones seguidas sin superar el mejor 1RM anterior a ellas. */
export function estancado(puntos: { rm: number }[], sesiones = 3): boolean {
  if (puntos.length <= sesiones) return false;
  const previas = Math.max(...puntos.slice(0, -sesiones).map((p) => p.rm));
  return puntos.slice(-sesiones).every((p) => p.rm <= previas + 1e-9);
}
