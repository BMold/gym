import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Confirmar, Paso, Etiqueta } from '../componentes/Formulario';
import { Fila, Grupo, Pantalla, Seccion } from '../componentes/Pantalla';
import { TarjetaDia } from '../componentes/TarjetaDia';
import { useAviso } from '../componentes/Aviso';
import { diaQueToca, iniciarSesion, nuevoId, sesionAbierta } from '../datos/acciones';
import { db } from '../datos/db';
import { fechaLarga, fechaLocal } from '../dominio/fechas';
import { minutosEstimados } from '../dominio/progresion';
import type { Actividad, DiaRutina } from '../dominio/tipos';

export function Entrenar() {
  const navegar = useNavigate();
  const [limite, setLimite] = useState(5);
  const d = useLiveQuery(async () => ({
    dias: await db.diasRutina.orderBy('orden').toArray(),
    abierta: await sesionAbierta(),
    toca: await diaQueToca(),
    nombres: new Map((await db.ejercicios.toArray()).map((e) => [e.id, e.nombre])),
    sesiones: (await db.sesiones.orderBy('fecha').reverse().toArray()).filter((s) => s.fin !== undefined).sort((a, b) => b.inicio - a.inicio),
  }));
  const empezar = async (dia?: DiaRutina) => navegar(`/entrenar/sesion/${await iniciarSesion(dia)}`);
  if (!d) return <Pantalla titulo="Entrenar">{null}</Pantalla>;

  return (
    <Pantalla titulo="Entrenar">
      {d.abierta ? (
        <section className="mt-5 rounded-xl bg-white p-4">
          <p className="text-gris">En curso</p>
          <h2 className="text-3xl font-extrabold [font-stretch:118%]">{d.abierta.nombreDia}</h2>
          <Link to={`/entrenar/sesion/${d.abierta.id}`} className="boton mt-4 min-h-14 w-full text-lg">Continuar entrenamiento</Link>
        </section>
      ) : (
        <>
          {d.toca && <TarjetaDia dia={d.toca} nombres={d.nombres} />}
          <Seccion titulo={d.toca ? 'O empieza otro día' : 'Elige el día'}>
            <Grupo>
              {d.dias.filter((x) => x.id !== d.toca?.id).map((dia) => (
                <Fila key={dia.id} titulo={dia.nombre} detalle={`${dia.ejercicios.length} ejercicios, unos ${minutosEstimados(dia.ejercicios)} min`} accion="Empezar" alTocar={() => void empezar(dia)} />
              ))}
              <Fila titulo="Entrenamiento libre" detalle="Eliges los ejercicios sobre la marcha" accion="Empezar" alTocar={() => void empezar()} />
            </Grupo>
          </Seccion>
        </>
      )}
      <Seccion titulo="Tu rutina">
        <Grupo>
          <Fila icono="lapiz" titulo="Editar rutina" detalle="Días, ejercicios, series y descansos" a="/entrenar/rutina" />
          <Fila icono="entrenar" titulo="Ejercicios" detalle="Historial de cada uno y crear nuevos" a="/entrenar/ejercicios" />
          <Fila icono="mas" titulo="Pasar notas a registro" detalle="Para un entrenamiento que ya hiciste" a="/entrenar/dictar" />
        </Grupo>
      </Seccion>
      <Actividades />
      <Seccion titulo="Entrenamientos anteriores">
        {d.sesiones.length === 0 ? <p>Aquí aparecerán cuando termines el primero.</p> : (
          <Grupo>{d.sesiones.slice(0, limite).map((s) => <Fila key={s.id} titulo={s.nombreDia} detalle={fechaLarga(s.fecha)} a={`/entrenar/sesion/${s.id}`} />)}</Grupo>
        )}
        {d.sesiones.length > limite && <button type="button" className="enlace" onClick={() => setLimite(limite + 20)}>Ver más</button>}
      </Seccion>
    </Pantalla>
  );
}

const INTENSIDAD = { 1: 'Suave', 2: 'Media', 3: 'Alta' } as const;

function Actividades() {
  const avisar = useAviso();
  const recientes = useLiveQuery(() => db.actividades.orderBy('fecha').reverse().limit(4).toArray());
  const [abierto, setAbierto] = useState(false);
  const [a, setA] = useState<Omit<Actividad, 'id' | 'minutos'>>({ fecha: fechaLocal(), tipo: 'futbol', intensidad: 2 });
  const [minutos, setMinutos] = useState<number | undefined>(60);

  return (
    <Seccion titulo="Fútbol y otra actividad">
      {!!recientes?.length && (
        <Grupo>{recientes.map((x) => (
          <li key={x.id} className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 px-4">
            <span className="min-w-0 flex-1 py-2"><span className="block font-bold text-tinta">{x.tipo === 'futbol' ? 'Fútbol' : 'Otra actividad'}, {x.minutos} min</span>{fechaLarga(x.fecha)}, intensidad {INTENSIDAD[x.intensidad].toLowerCase()}</span>
            <Confirmar texto="Borrar" pregunta="¿Borrar esta actividad?" accion="Borrar actividad" onConfirmar={() => db.actividades.delete(x.id)} />
          </li>
        ))}</Grupo>
      )}
      {!abierto ? <button type="button" className="boton-sec mt-2 w-full" onClick={() => { setA({ ...a, fecha: fechaLocal() }); setAbierto(true); }}>Añadir actividad</button> : (
        <form className="mt-2 space-y-3" onSubmit={(e) => {
          e.preventDefault();
          if (!minutos || !a.fecha) return;
          const id = nuevoId();
          void db.actividades.add({ id, ...a, minutos }).then(() => {
            setAbierto(false);
            avisar({ texto: 'Actividad guardada', deshacer: () => db.actividades.delete(id) });
          });
        }}>
          <div className="grid grid-cols-2 gap-3">
            <Etiqueta texto="Fecha"><input type="date" className="campo" required value={a.fecha} onChange={(e) => setA({ ...a, fecha: e.target.value })} /></Etiqueta>
            <Etiqueta texto="Tipo">
              <select className="campo" value={a.tipo} onChange={(e) => setA({ ...a, tipo: e.target.value as Actividad['tipo'] })}>
                <option value="futbol">Fútbol</option><option value="otro">Otra</option>
              </select>
            </Etiqueta>
          </div>
          <Paso etiqueta="Minutos" valor={minutos} onChange={setMinutos} paso={5} />
          <Etiqueta texto="Intensidad">
            <select className="campo" value={a.intensidad} onChange={(e) => setA({ ...a, intensidad: Number(e.target.value) as Actividad['intensidad'] })}>
              {([1, 2, 3] as const).map((i) => <option key={i} value={i}>{INTENSIDAD[i]}</option>)}
            </select>
          </Etiqueta>
          <div className="flex gap-2">
            <button className="boton" disabled={!minutos}>Guardar actividad</button>
            <button type="button" className="boton-sec" onClick={() => setAbierto(false)}>Cancelar</button>
          </div>
        </form>
      )}
    </Seccion>
  );
}
