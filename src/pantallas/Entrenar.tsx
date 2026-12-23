import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Confirmar, Paso, Etiqueta } from '../componentes/Formulario';
import { Pantalla, Seccion } from '../componentes/Pantalla';
import { useAviso } from '../componentes/Aviso';
import { diaQueToca, iniciarSesion, nuevoId, sesionAbierta } from '../datos/acciones';
import { db } from '../datos/db';
import { fechaLarga, fechaLocal } from '../dominio/fechas';
import type { Actividad, DiaRutina } from '../dominio/tipos';

export function Entrenar() {
  const navegar = useNavigate();
  const [limite, setLimite] = useState(5);
  const d = useLiveQuery(async () => ({
    dias: await db.diasRutina.orderBy('orden').toArray(),
    abierta: await sesionAbierta(),
    toca: await diaQueToca(),
    sesiones: (await db.sesiones.orderBy('fecha').reverse().toArray()).filter((s) => s.fin !== undefined).sort((a, b) => b.inicio - a.inicio),
  }));
  const empezar = async (dia?: DiaRutina) => navegar(`/entrenar/sesion/${await iniciarSesion(dia)}`);
  if (!d) return <Pantalla titulo="Entrenar">{null}</Pantalla>;

  return (
    <Pantalla titulo="Entrenar">
      {d.abierta ? (
        <Seccion titulo={`${d.abierta.nombreDia} en curso`}>
          <Link to={`/entrenar/sesion/${d.abierta.id}`} className="boton mt-2 w-full">Continuar entrenamiento</Link>
        </Seccion>
      ) : (
        <Seccion titulo="Elige el día">
          <ul className="mt-2 space-y-2">
            {d.dias.map((dia) => {
              const toca = dia.id === d.toca?.id;
              return (
                <li key={dia.id}>
                  <button type="button" onClick={() => void empezar(dia)}
                    className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-lg px-4 text-left text-tinta ${toca ? 'bg-amarillo' : 'bg-white'}`}>
                    <span className="text-lg font-bold">{dia.nombre}</span>
                    <span>{toca ? 'Toca hoy' : `${dia.ejercicios.length} ejercicios`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="enlace mt-1" onClick={() => void empezar()}>Entrenamiento libre</button>
        </Seccion>
      )}
      <Seccion titulo="Rutina y ejercicios">
        <div className="flex flex-wrap gap-x-6">
          <Link className="enlace" to="/entrenar/rutina">Editar rutina</Link>
          <Link className="enlace" to="/entrenar/ejercicios">Ver ejercicios</Link>
          <Link className="enlace" to="/entrenar/dictar">Pasar notas a registro</Link>
        </div>
      </Seccion>
      <Actividades />
      <Seccion titulo="Entrenamientos anteriores">
        {d.sesiones.length === 0 && <p>Todavía no hay ninguno.</p>}
        <ul className="divide-y divide-linea">
          {d.sesiones.slice(0, limite).map((s) => (
            <li key={s.id}>
              <Link to={`/entrenar/sesion/${s.id}`} className="flex min-h-14 items-center justify-between gap-3">
                <span className="font-bold text-tinta">{s.nombreDia}</span><span className="text-right">{fechaLarga(s.fecha)}</span>
              </Link>
            </li>
          ))}
        </ul>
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
      <ul className="divide-y divide-linea">
        {recientes?.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-3">
            <span>{fechaLarga(x.fecha)}: {x.tipo === 'futbol' ? 'fútbol' : 'otra'}, {x.minutos} min, {INTENSIDAD[x.intensidad].toLowerCase()}</span>
            <Confirmar texto="Borrar" pregunta="¿Borrar esta actividad?" accion="Borrar actividad" onConfirmar={() => db.actividades.delete(x.id)} />
          </li>
        ))}
      </ul>
      {!abierto ? <button type="button" className="enlace" onClick={() => { setA({ ...a, fecha: fechaLocal() }); setAbierto(true); }}>Añadir actividad</button> : (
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
