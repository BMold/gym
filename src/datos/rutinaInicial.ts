import type { DiaRutina, Ejercicio, EjercicioDeRutina, Musculo } from '../dominio/tipos';

const ej = (
  id: string, nombre: string, directos: Musculo[], indirectos: Musculo[] = [],
  incrementoKg = 2.5, carga: Ejercicio['carga'] = 'externa', notas?: string,
): Ejercicio => ({
  id, nombre, carga, incrementoKg, archivado: false, ...(notas ? { notas } : {}),
  musculos: [
    ...directos.map((musculo) => ({ musculo, factor: 1 as const })),
    ...indirectos.map((musculo) => ({ musculo, factor: 0.5 as const })),
  ],
});

/** Ejemplo editable. Sin prensa de piernas, peso muerto ni peso muerto rumano. */
export const EJERCICIOS_INICIALES: Ejercicio[] = [
  ej('hack-squat', 'Hack squat', ['cuadriceps'], ['gluteo'], 5),
  ej('bulgara-smith', 'Sentadilla búlgara en Smith', ['cuadriceps', 'gluteo'], [], 2.5, 'externa', 'Repeticiones por pierna.'),
  ej('hip-thrust-smith', 'Hip thrust en Smith', ['gluteo'], ['isquios'], 5),
  ej('curl-femoral-sentado', 'Curl femoral sentado', ['isquios']),
  ej('curl-femoral-tumbado', 'Curl femoral tumbado', ['isquios']),
  ej('nordico', 'Curl nórdico', ['isquios'], [], 0, 'corporal', 'Baja lento; ayúdate con las manos al subir.'),
  ej('pantorrilla-pie', 'Elevación de pantorrilla de pie', ['pantorrilla'], [], 5),
  ej('press-inclinado-mancuernas', 'Press inclinado con mancuernas', ['pecho'], ['hombro_frontal', 'triceps'], 2, 'por_mancuerna'),
  ej('press-banca', 'Press de banca', ['pecho'], ['hombro_frontal', 'triceps']),
  ej('press-hombro-mancuernas', 'Press de hombros con mancuernas', ['hombro_frontal'], ['hombro_lateral', 'triceps'], 2, 'por_mancuerna'),
  ej('jalon', 'Jalón al pecho', ['espalda'], ['biceps']),
  ej('dominadas', 'Dominadas', ['espalda'], ['biceps'], 2.5, 'corporal', 'En peso anota solo el lastre.'),
  ej('remo-pecho-apoyado', 'Remo con pecho apoyado', ['espalda'], ['hombro_posterior', 'biceps']),
  ej('elevacion-lateral', 'Elevación lateral con mancuernas', ['hombro_lateral'], [], 1, 'por_mancuerna'),
  ej('elevacion-lateral-polea', 'Elevación lateral en polea', ['hombro_lateral'], [], 1.25),
  ej('face-pull', 'Face pull', ['hombro_posterior'], ['espalda']),
  ej('pajaros-maquina', 'Pájaros en máquina', ['hombro_posterior']),
  ej('curl-mancuernas', 'Curl con mancuernas', ['biceps'], [], 1, 'por_mancuerna'),
  ej('triceps-polea', 'Extensión de tríceps en polea', ['triceps']),
  ej('crunch-polea', 'Crunch en polea', ['core']),
  ej('flexiones', 'Flexiones', ['pecho'], ['triceps', 'hombro_frontal'], 0, 'corporal'),
  ej('remo-mancuerna', 'Remo con mancuerna', ['espalda'], ['biceps'], 2, 'por_mancuerna', 'Repeticiones por brazo.'),
  ej('dead-bug', 'Dead bug', ['core'], [], 0, 'corporal', 'Repeticiones por lado.'),
];

const en = (ejercicioId: string, series: number, repsMin: number, repsMax: number, descansoSeg: number, rirObjetivo = 2): EjercicioDeRutina =>
  ({ ejercicioId, series, repsMin, repsMax, rirObjetivo, descansoSeg });

export const DIAS_INICIALES: DiaRutina[] = [
  { id: 'dia-a', nombre: 'Día A', orden: 1, lugar: 'gym', ejercicios: [
    en('hack-squat', 3, 6, 10, 120), en('press-inclinado-mancuernas', 3, 6, 10, 120), en('jalon', 3, 8, 12, 120),
    en('curl-femoral-sentado', 3, 8, 12, 90), en('elevacion-lateral', 3, 12, 20, 60, 1), en('face-pull', 2, 12, 15, 60, 1),
  ] },
  { id: 'dia-b', nombre: 'Día B', orden: 2, lugar: 'gym', ejercicios: [
    en('remo-pecho-apoyado', 3, 8, 12, 120), en('press-hombro-mancuernas', 3, 6, 10, 120), en('bulgara-smith', 2, 8, 12, 120),
    en('curl-femoral-tumbado', 3, 8, 12, 90), en('elevacion-lateral-polea', 3, 12, 20, 60, 1), en('triceps-polea', 2, 10, 15, 60, 1),
    en('curl-mancuernas', 2, 8, 12, 60, 1),
  ] },
  { id: 'dia-c', nombre: 'Día C', orden: 3, lugar: 'gym', ejercicios: [
    en('dominadas', 3, 6, 10, 120), en('press-banca', 3, 6, 10, 120), en('hip-thrust-smith', 3, 8, 12, 120),
    en('nordico', 2, 5, 8, 90), en('pajaros-maquina', 3, 12, 20, 60, 1), en('pantorrilla-pie', 2, 10, 15, 60, 1),
    en('crunch-polea', 2, 10, 15, 60),
  ] },
  { id: 'casa', nombre: 'Casa', orden: 4, lugar: 'casa', ejercicios: [
    en('flexiones', 2, 10, 20, 60), en('remo-mancuerna', 2, 10, 15, 60), en('elevacion-lateral', 3, 12, 20, 45, 1), en('dead-bug', 2, 8, 12, 45),
  ] },
];
