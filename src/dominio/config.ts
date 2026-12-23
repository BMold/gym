/** Valores iniciales del plan. Todos se editan en Ajustes. */
export interface Config {
  protMinPorKg: number;
  protMaxPorKg: number;
  /** % del peso corporal por semana */
  ritmoMin: number;
  ritmoMax: number;
  seriesReferencia: number;
  ajusteKcal: number;
}

export const CONFIG_INICIAL: Config = {
  protMinPorKg: 1.6,
  protMaxPorKg: 2.2,
  ritmoMin: 0.25,
  ritmoMax: 0.5,
  seriesReferencia: 10,
  ajusteKcal: 150,
};
