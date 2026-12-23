import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../datos/db';
import { fechaLarga, semanaDe, type FechaLocal } from '../dominio/fechas';

const letras = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** La semana como una barra: cada día entrenado es un disco cargado. */
export function Semana({ hoy }: { hoy: FechaLocal }) {
  const dias = semanaDe(hoy);
  const entrenados = useLiveQuery(async () => {
    const sesiones = await db.sesiones.where('fecha').between(dias[0], dias[6], true, true).toArray();
    return new Set(sesiones.map((s) => s.fecha));
  }, [hoy]);

  return (
    <ol aria-label="Entrenamientos de esta semana" className="relative mt-5 grid grid-cols-7 before:absolute before:inset-x-0 before:top-5 before:h-1 before:-translate-y-1/2 before:rounded-full before:bg-white/40">
      {dias.map((dia, i) => {
        const hecho = entrenados?.has(dia) ?? false;
        const esHoy = dia === hoy;
        return (
          <li key={dia} aria-current={esHoy ? 'date' : undefined} aria-label={`${fechaLarga(dia)}: ${hecho ? 'entrenado' : 'sin entrenamiento'}`} className="relative flex flex-col items-center gap-1">
            <span className="grid h-10 place-items-center">
              {hecho
                ? <span className="size-10 rounded-full border-[11px] border-amarillo bg-tinta" />
                : <span className="size-4 rounded-full border-2 border-white bg-azul" />}
            </span>
            <span aria-hidden="true" className={esHoy ? 'rounded-full bg-white px-2 font-bold text-azul' : 'px-2'}>{letras[i]}</span>
          </li>
        );
      })}
    </ol>
  );
}
