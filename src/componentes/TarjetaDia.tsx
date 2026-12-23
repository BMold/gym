import { useNavigate } from 'react-router';
import { iniciarSesion } from '../datos/acciones';
import { minutosEstimados } from '../dominio/progresion';
import type { DiaRutina } from '../dominio/tipos';

/** El día que toca, con el botón para empezar. Con `nombres`, lista también los ejercicios. */
export function TarjetaDia({ dia, nombres }: { dia: DiaRutina; nombres?: Map<string, string> }) {
  const navegar = useNavigate();
  return (
    <section className="mt-5 rounded-xl bg-white p-4">
      <p className="text-gris">Hoy toca</p>
      <h2 className="text-3xl font-extrabold [font-stretch:118%]">{dia.nombre}</h2>
      <p className="mt-1 text-gris">{dia.ejercicios.length} ejercicios, unos {minutosEstimados(dia.ejercicios)} min</p>
      {nombres && (
        <ul className="mt-2 divide-y divide-linea">
          {dia.ejercicios.map((e) => (
            <li key={e.ejercicioId} className="flex justify-between gap-3 py-2"><span>{nombres.get(e.ejercicioId)}</span>
              <span className="shrink-0 text-gris tabular-nums">{e.series} × {e.repsMin}{e.repsMax !== e.repsMin && ` a ${e.repsMax}`}</span></li>
          ))}
        </ul>
      )}
      <button type="button" className="boton mt-4 min-h-14 w-full text-lg" onClick={() => void iniciarSesion(dia).then((id) => navegar(`/entrenar/sesion/${id}`))}>Empezar {dia.nombre}</button>
    </section>
  );
}
