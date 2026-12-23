import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CampoNumero, Confirmar, Etiqueta } from '../componentes/Formulario';
import { Icono } from '../componentes/Icono';
import { Fila, Grupo, Pantalla } from '../componentes/Pantalla';
import { SelectorEjercicio } from '../componentes/SelectorEjercicio';
import { nuevoId, PLAN_NUEVO } from '../datos/acciones';
import { db } from '../datos/db';
import { formato } from '../dominio/numeros';
import { minutosEstimados } from '../dominio/progresion';
import type { DiaRutina, EjercicioDeRutina } from '../dominio/tipos';

export function Rutina() {
  const navegar = useNavigate();
  const dias = useLiveQuery(() => db.diasRutina.orderBy('orden').toArray());
  // La lista "Prepara la app" de Hoy marca este paso al visitar la rutina.
  useEffect(() => { void db.transaction('rw', db.ajustes, async () => { await db.ajustes.put({ clave: 'guia', valor: { ...((await db.ajustes.get('guia'))?.valor as object | undefined), rutina: true } }); }); }, []);
  const subir = async (i: number) => {
    const a = dias![i]!, b = dias![i - 1]!;
    await db.diasRutina.bulkPut([{ ...a, orden: b.orden }, { ...b, orden: a.orden }]);
  };
  return (
    <Pantalla titulo="Rutina" volver="/entrenar">
      <ul className="space-y-2 pt-4">
        {dias?.map((d, i) => (
          <li key={d.id} className="flex overflow-hidden rounded-xl bg-white">
            <Link to={`/entrenar/rutina/${d.id}`} className="flex min-h-16 flex-1 items-center gap-3 px-4 py-2"><span className="flex-1"><span className="block font-bold">{d.nombre}</span>
              <span className="text-gris">{d.lugar === 'gym' ? 'Gym' : 'Casa'}, {d.ejercicios.length} ejercicios, unos {minutosEstimados(d.ejercicios)} min</span></span><Icono nombre="sig" clase="size-5" /></Link>
            {i > 0 && <button type="button" className="grid w-14 place-items-center border-l border-linea" aria-label={`Subir ${d.nombre}`} onClick={() => void subir(i)}><Icono nombre="arriba" clase="size-5" /></button>}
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
  const [abierto, setAbierto] = useState<string>();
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
      <p className="pb-2 text-gris">Toca un ejercicio para cambiar sus series, repeticiones o descanso.</p>
      <Grupo>
        {dia.ejercicios.map((e, i) => {
          const nombre = nombres.get(e.ejercicioId) ?? '';
          const detalle = `${e.series} × ${e.repsMin} a ${e.repsMax}, RIR ${formato(e.rirObjetivo)}, descanso ${e.descansoSeg} s`;
          if (abierto !== e.ejercicioId) return <Fila key={e.ejercicioId} titulo={nombre} detalle={detalle} accion="Editar" alTocar={() => setAbierto(e.ejercicioId)} />;
          return (
            <li key={e.ejercicioId} className="border-l-4 border-l-azul p-4">
              <h2>{nombre}</h2>
              <EditarPlan plan={e} onCambio={(n) => void setEj((es) => es.map((x, j) => (j === i ? n : x)))} />
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="boton-sec" onClick={() => setAbierto(undefined)}>Listo</button>
                {i > 0 && <button type="button" className="min-h-12 px-3 font-bold text-azul" onClick={() => void setEj((es) => es.map((x, j) => (j === i - 1 ? es[i]! : j === i ? es[i - 1]! : x)))}>Subir</button>}
                <button type="button" className="min-h-12 px-3 font-bold text-rojo" onClick={() => { setAbierto(undefined); void setEj((es) => es.filter((_, j) => j !== i)); }}>Quitar</button>
              </div>
            </li>
          );
        })}
      </Grupo>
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
