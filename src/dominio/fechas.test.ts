import { describe, expect, it } from 'vitest';
import { aDate, fechaLarga, fechaLocal, semanaDe, sumarDias } from './fechas';

describe('fechas locales en America/La_Paz', () => {
  it('las pruebas corren en UTC-4', () => {
    expect(new Date().getTimezoneOffset()).toBe(240);
  });
  it('un registro a las 23:30 queda en el día correcto', () => {
    const noche = new Date('2026-03-10T23:30:00-04:00');
    expect(noche.toISOString().slice(0, 10)).toBe('2026-03-11'); // el error que evitamos
    expect(fechaLocal(noche)).toBe('2026-03-10');
  });
  it('ida y vuelta sin cambiar el día', () => {
    expect(fechaLocal(aDate('2026-01-05'))).toBe('2026-01-05');
  });
  it('rechaza fechas que no existen', () => {
    expect(() => aDate('2026-02-30')).toThrow();
    expect(() => aDate('5/1/2026')).toThrow();
  });
  it('suma días cruzando mes y año', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2028-03-01', -1)).toBe('2028-02-29');
  });
  it('la semana va de lunes a domingo', () => {
    const semana = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'];
    expect(semanaDe('2026-12-21')).toEqual(semana);
    expect(semanaDe('2026-12-27')).toEqual(semana);
  });
  it('escribe la fecha en español', () => {
    expect(fechaLarga('2026-12-22')).toBe('Martes 22 de diciembre');
  });
});
