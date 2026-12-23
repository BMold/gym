import Dexie, { type EntityTable } from 'dexie';
import type {
  Actividad, Comida, ComidaGuardada, DiaRutina, Ejercicio, Foto, Medicion, Meta, Serie, Sesion,
} from '../dominio/tipos';
import { DIAS_INICIALES, EJERCICIOS_INICIALES } from './rutinaInicial';

/** Valores sueltos: 'config', 'descanso', 'ultimoRespaldo', 'ultimoRespaldoFotos'. */
export interface Ajuste {
  clave: string;
  valor: unknown;
}

export class BaseDatos extends Dexie {
  ejercicios!: EntityTable<Ejercicio, 'id'>;
  diasRutina!: EntityTable<DiaRutina, 'id'>;
  sesiones!: EntityTable<Sesion, 'id'>;
  series!: EntityTable<Serie, 'id'>;
  actividades!: EntityTable<Actividad, 'id'>;
  comidas!: EntityTable<Comida, 'id'>;
  comidasGuardadas!: EntityTable<ComidaGuardada, 'id'>;
  mediciones!: EntityTable<Medicion, 'id'>;
  fotos!: EntityTable<Foto, 'id'>;
  metas!: EntityTable<Meta, 'id'>;
  ajustes!: EntityTable<Ajuste, 'clave'>;

  constructor(nombre = 'progreso-muscular') {
    super(nombre);
    // Versión publicada: no modificar. Todo cambio va en un this.version(2) nuevo.
    this.version(1).stores({
      ejercicios: 'id',
      diasRutina: 'id, orden',
      sesiones: 'id, fecha',
      series: 'id, sesionId, [ejercicioId+fecha]',
      actividades: 'id, fecha',
      comidas: 'id, fecha',
      comidasGuardadas: 'id, usos',
      mediciones: 'id, fecha',
      fotos: 'id, fecha',
      metas: 'id, desde',
      ajustes: 'clave',
    });
    // Solo al crear la base por primera vez.
    this.on('populate', () => this.cargarRutinaInicial());
  }

  async cargarRutinaInicial() {
    await this.ejercicios.bulkAdd(EJERCICIOS_INICIALES);
    await this.diasRutina.bulkAdd(DIAS_INICIALES);
  }
}

export const db = new BaseDatos();
