import type { FechaLocal } from './fechas';

export type Musculo =
  | 'pecho' | 'espalda' | 'hombro_lateral' | 'hombro_frontal' | 'hombro_posterior'
  | 'biceps' | 'triceps' | 'cuadriceps' | 'isquios' | 'gluteo' | 'pantorrilla' | 'core';

export interface Ejercicio {
  id: string;
  nombre: string;
  /** Directo = 1, indirecto = 0.5 */
  musculos: { musculo: Musculo; factor: 1 | 0.5 }[];
  carga: 'externa' | 'corporal' | 'por_mancuerna';
  incrementoKg: number;
  notas?: string;
  /** Los ejercicios se archivan, no se borran, para no romper el historial. */
  archivado: boolean;
}

export interface EjercicioDeRutina {
  ejercicioId: string;
  series: number;
  repsMin: number;
  repsMax: number;
  rirObjetivo: number;
  descansoSeg: number;
}

export interface DiaRutina {
  id: string;
  nombre: string;
  orden: number;
  lugar: 'gym' | 'casa';
  ejercicios: EjercicioDeRutina[];
}

/** Copia de la rutina al empezar: editarla después no cambia entrenamientos ya hechos. */
export interface EjercicioDeSesion extends EjercicioDeRutina {
  saltado?: boolean;
}

export interface Sesion {
  id: string;
  fecha: FechaLocal;
  /** Milisegundos desde epoch */
  inicio: number;
  fin?: number;
  diaRutinaId?: string;
  nombreDia: string;
  plan: EjercicioDeSesion[];
  notas?: string;
}

export interface Serie {
  id: string;
  sesionId: string;
  ejercicioId: string;
  fecha: FechaLocal;
  orden: number;
  pesoKg: number;
  reps: number;
  rir: number;
  calentamiento: boolean;
}

export interface Actividad {
  id: string;
  fecha: FechaLocal;
  tipo: 'futbol' | 'otro';
  minutos: number;
  intensidad: 1 | 2 | 3;
}

export interface Item {
  nombre: string;
  g: number;
  kcal: number;
  prot: number;
  carb: number;
  grasa: number;
}

export interface Comida {
  id: string;
  fecha: FechaLocal;
  hora: string;
  nombre: string;
  items: Item[];
  origen: 'ia' | 'manual' | 'guardada';
  confianza?: 'baja' | 'media' | 'alta';
}

export interface ComidaGuardada {
  id: string;
  nombre: string;
  items: Item[];
  usos: number;
}

export interface Medicion {
  id: string;
  fecha: FechaLocal;
  pesoKg?: number;
  cinturaCm?: number;
  hombrosCm?: number;
  pechoCm?: number;
  brazoCm?: number;
  musloCm?: number;
}

export interface Foto {
  id: string;
  fecha: FechaLocal;
  pose: 'frente' | 'lado' | 'espalda';
  imagen: Blob;
}

/** Historial de metas: rige la más reciente con `desde` <= fecha. */
export interface Meta {
  id: string;
  desde: FechaLocal;
  kcal: number;
  protG: number;
}
