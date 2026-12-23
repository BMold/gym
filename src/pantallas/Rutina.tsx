import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CampoNumero, Confirmar, Etiqueta } from '../componentes/Formulario';
import { Pantalla } from '../componentes/Pantalla';
import { SelectorEjercicio } from '../componentes/SelectorEjercicio';
import { nuevoId, PLAN_NUEVO } from '../datos/acciones';
import { db } from '../datos/db';
import type { DiaRutina, EjercicioDeRutina } from '../dominio/tipos';

export function Rutina() {
  const navegar = useNavigate();
  const dias = useLiveQuery(() => db.diasRutina.orderBy('orden').toArray());
  const subir = async (i: number) => {
    const a = dias![i]!, b = dias![i - 1]!;
    await db.diasRutina.bulkPut([{ ...a, orden: b.orden }, { ...b, orden: a.orden }]);
  };
  return (
    <Pantalla titulo="Rutina" volver="/entrenar">
      <ul className="divide-y divide-linea">
        {dias?.map((d, i) => (
          <li key={d.id} className="flex min-h-16 items-center justify-between gap-3">
            <Link to={`/entrenar/rutina/${d.id}`} className="flex-1 py-2"><span className="block font-bold">{d.nombre}</span>
              <span className="text-gris">{d.lugar === 'gym' ? 'Gym' : 'Casa'}, {d.ejercicios.length} ejercicios</span></Link>
            {i > 0 && <button type="button" className="enlace" aria-label={`Subir ${d.nombre}`} onClick={() => void subir(i)}>Subir</button>}
          </li>
        ))}
      </ul>
      <button type="button" className="boton mt-4 w-full" onClick={() => {
        const id = nuevoId();
        const orden = Math.max(0, ...(dias ?? []).map((d) => d.orden)) + 1;
        void db.diasRutina.add({ id, nombre: `Día ${orden}`, orden, lugar: 'gym', ejercicios: [] }).then(() => navegar(`/entrenar/rutina/${id}`));
      }}>Añadir día</button>
      <p className="py-4 text-gris">Los cambios se aplican al próximo entrenamiento. Los anteriores no se modifican.</p>
    </Pantalla>
  );
}

const CAMPOS = [['series', 'Series'], ['repsMin', 'Reps mín.'], ['repsMax', 'Reps máx.'], ['rirObjetivo', 'RIR'], ['descansoSeg', 'Descanso (s)']] as const;

export function DiaPantalla() {
  const { diaId = '' } = useParams();
  const navegar = useNavigate();
  const [anadir, setAnadir] = useState(false);
  const d = useLiveQuery(async () => ({
    dia: await db.diasRutina.get(diaId), nombres: new Map((await db.ejercicios.toArray()).map((e) => [e.id, e.nombre])),
  }), [diaId]);
  if (!d?.dia) return <Pantalla titulo="Rutina" volver="/entrenar/rutina">{d && <p className="py-5">Este día ya no existe.</p>}</Pantalla>;
  const { dia, nombres } = d;
  const cambiar = (c: Partial<DiaRutina>) => db.diasRutina.update(dia.id, c);
  const setEj = (f: (es: EjercicioDeRutina[]) => EjercicioDeRutina[]) => cambiar({ ejercicios: f(dia.ejercicios) });

  return (
    <Pantalla titulo={dia.nombre || 'Sin nombre'} volver="/entrenar/rutina">
      <div className="grid grid-cols-2 gap-3 py-4">
        <NombreDia key={dia.id} inicial={dia.nombre} onCambio={(nombre) => void cambiar({ nombre })} />
        <Etiqueta texto="Lugar">
          <select className="campo" value={dia.lugar} onChange={(e) => void cambiar({ lugar: e.target.value as DiaRutina['lugar'] })}>
            <option value="gym">Gym</option><option value="casa">Casa</option>
          </select>
        </Etiqueta>
      </div>
      <ol className="divide-y divide-linea border-y border-linea">
        {dia.ejercicios.map((e, i) => (
          <li key={e.ejercicioId} className="py-3">
            <h2>{nombres.get(e.ejercicioId)}</h2>
            <EditarPlan plan={e} onCambio={(n) => void setEj((es) => es.map((x, j) => (j === i ? n : x)))} />
            <div className="flex gap-x-6">
              {i > 0 && <button type="button" className="enlace" onClick={() => void setEj((es) => es.map((x, j) => (j === i - 1 ? es[i]! : j === i ? es[i - 1]! : x)))}>Subir</button>}
              <button type="button" className="enlace text-rojo" onClick={() => void setEj((es) => es.filter((_, j) => j !== i))}>Quitar</button>
            </div>
          </li>
        ))}
      </ol>
      <div className="space-y-2 py-4">
        {anadir
          ? <SelectorEjercicio excluir={dia.ejercicios.map((e) => e.ejercicioId)} onCancelar={() => setAnadir(false)}
            onElegir={(ejercicioId) => { setAnadir(false); void setEj((es) => [...es, { ejercicioId, ...PLAN_NUEVO }]); }} />
          : <button type="button" className="boton w-full" onClick={() => setAnadir(true)}>Añadir ejercicio</button>}
        <Confirmar texto="Borrar día" pregunta={`Se borrará "${dia.nombre}" de la rutina. Tus entrenamientos anteriores se conservan.`} accion="Borrar día"
          onConfirmar={() => db.diasRutina.delete(dia.id).then(() => navegar('/entrenar/rutina'))} />
      </div>
    </Pantalla>
  );
}

function NombreDia({ inicial, onCambio }: { inicial: string; onCambio: (n: string) => void }) {
  const [n, setN] = useState(inicial);
  return <Etiqueta texto="Nombre"><input className="campo" value={n} onChange={(e) => { setN(e.target.value); if (e.target.value.trim()) onCambio(e.target.value.trim()); }} /></Etiqueta>;
}

/** Solo guarda cuando todos los campos son coherentes. */
function EditarPlan({ plan, onCambio }: { plan: EjercicioDeRutina; onCambio: (p: EjercicioDeRutina) => void }) {
  const [b, setB] = useState<Record<(typeof CAMPOS)[number][0], number | undefined>>(plan);
  const error = (x: typeof b) => {
    if (CAMPOS.some(([c]) => x[c] === undefined)) return 'Completa todos los campos para guardar.';
    if (!x.series || !Number.isInteger(x.series) || !x.repsMin || !Number.isInteger(x.repsMin) || !Number.isInteger(x.repsMax)) return 'Series y repeticiones deben ser enteros mayores que 0.';
    return x.repsMin > x.repsMax! ? 'El mínimo de repeticiones supera al máximo.' : undefined;
  };
  const e = error(b);
  return (
    <>
      <div className="my-2 grid grid-cols-3 gap-2">
        {CAMPOS.map(([c, nombre]) => (
          <CampoNumero key={c} etiqueta={nombre} valor={b[c]} onChange={(v) => {
            const n = { ...b, [c]: v };
            setB(n);
            if (!error(n)) onCambio({ ...plan, ...(n as Pick<EjercicioDeRutina, keyof typeof b>) });
          }} />
        ))}
      </div>
      {e && <p role="alert" className="text-rojo">{e}</p>}
    </>
  );
}
