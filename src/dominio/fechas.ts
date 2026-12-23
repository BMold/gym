/** Fecha local en formato YYYY-MM-DD. Nunca se deriva de toISOString(), que usa UTC. */
export type FechaLocal = string;

const dos = (n: number) => String(n).padStart(2, '0');

export function fechaLocal(d: Date = new Date()): FechaLocal {
  return `${String(d.getFullYear()).padStart(4, '0')}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Medianoche local. `new Date('2026-01-05')` sería medianoche UTC: el día anterior en Bolivia. */
export function aDate(fecha: FechaLocal): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!m) throw new Error(`Fecha inválida: ${fecha}`);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (fechaLocal(d) !== fecha) throw new Error(`Fecha inválida: ${fecha}`);
  return d;
}

export function sumarDias(fecha: FechaLocal, dias: number): FechaLocal {
  const d = aDate(fecha);
  d.setDate(d.getDate() + dias);
  return fechaLocal(d);
}

/** Los siete días, de lunes a domingo, de la semana que contiene la fecha. */
export function semanaDe(fecha: FechaLocal): FechaLocal[] {
  const desdeLunes = (aDate(fecha).getDay() + 6) % 7;
  const lunes = sumarDias(fecha, -desdeLunes);
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

/** "Martes 22 de diciembre" */
export function fechaLarga(fecha: FechaLocal): string {
  const d = aDate(fecha);
  const dia = d.toLocaleDateString('es', { weekday: 'long' });
  const mes = d.toLocaleDateString('es', { month: 'long' });
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${d.getDate()} de ${mes}`;
}
