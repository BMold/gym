import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAviso } from '../componentes/Aviso';
import { CampoNumero, Etiqueta } from '../componentes/Formulario';
import { Pantalla, Seccion } from '../componentes/Pantalla';
import { nuevoId } from '../datos/acciones';
import { db } from '../datos/db';
import { fechaLarga } from '../dominio/fechas';
import { estancado, fuerzaPorSesion } from '../dominio/fuerza';
import { formato } from '../dominio/numeros';
import type { Ejercicio, Musculo } from '../dominio/tipos';
import { LISTA_MUSCULOS, MUSCULOS } from '../dominio/volumen';

const Grafica = lazy(() => import('../componentes/Grafica'));

export function Ejercicios() {
  const [archivados, setArchivados] = useState(false);
  const lista = useLiveQuery(async () => (await db.ejercicios.toArray()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  const hay = lista?.some((e) => e.archivado);
  return (
    <Pantalla titulo="Ejercicios" volver="/entrenar">
      <Link className="boton mt-4 w-full" to="/entrenar/ejercicio/nuevo">Crear ejercicio</Link>
      <ul className="mt-3 divide-y divide-linea">
        {lista?.filter((e) => archivados || !e.archivado).map((e) => (
          <li key={e.id}><Link className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 py-1" to={`/entrenar/ejercicio/${e.id}`}>
            <span className="font-bold">{e.nombre}</span>
            <span className="text-gris">{e.archivado ? 'Archivado' : e.musculos.filter((m) => m.factor === 1).map((m) => MUSCULOS[m.musculo]).join(', ')}</span>
          </Link></li>
        ))}
      </ul>
      {hay && <button type="button" className="enlace" onClick={() => setArchivados(!archivados)}>{archivados ? 'Ocultar archivados' : 'Ver archivados'}</button>}
    </Pantalla>
  );
}

const NUEVO: Ejercicio = { id: '', nombre: '', musculos: [], carga: 'externa', incrementoKg: 2.5, archivado: false };

export function EjercicioPantalla() {
  const { id = '' } = useParams();
  const [editar, setEditar] = useState(false);
  const d = useLiveQuery(async () => ({
    e: await db.ejercicios.get(id),
    series: await db.series.where('[ejercicioId+fecha]').between([id, ''], [id, '\uffff']).toArray(),
  }), [id]);
  if (id === 'nuevo') return <Pantalla titulo="Crear ejercicio" volver="/entrenar/ejercicios"><FormEjercicio inicial={NUEVO} /></Pantalla>;
  if (!d?.e) return <Pantalla titulo="Ejercicio" volver="/entrenar/ejercicios">{d && <p className="py-5">Este ejercicio no existe.</p>}</Pantalla>;
  const { e, series } = d;
  const puntos = fuerzaPorSesion(series);
  const sesiones = [...Map.groupBy(series, (s) => s.sesionId)].sort((a, b) => b[1][0]!.fecha.localeCompare(a[1][0]!.fecha));

  return (
    <Pantalla titulo={e.nombre} volver="/entrenar/ejercicios">
      <Seccion titulo="Fuerza">
        {puntos.length ? (
          <>
            {estancado(puntos) && <p className="mb-2 text-tinta">Llevas 3 sesiones sin mejorar tu 1RM estimado. Es solo un aviso: la rutina no cambia.</p>}
            <Suspense><Grafica nombre="1RM estimado" unidad="kg" puntos={puntos.map((p) => ({ fecha: p.fecha, valor: p.rm }))} /></Suspense>
          </>
        ) : <p>Sin datos. El 1RM se estima con series con peso de hasta 12 repeticiones.</p>}
      </Seccion>
      <Seccion titulo="Historial">
        {!sesiones.length && <p>Todavía no lo has registrado.</p>}
        <ul className="divide-y divide-linea">
          {sesiones.slice(0, 30).map(([sid, ss]) => (
            <li key={sid}><Link className="block py-2" to={`/entrenar/sesion/${sid}`}>
              <span className="block font-bold text-tinta">{fechaLarga(ss[0]!.fecha)}</span>
              {ss.filter((s) => !s.calentamiento).sort((a, b) => a.orden - b.orden).map((s) => `${formato(s.pesoKg, 2)} kg × ${s.reps} (RIR ${formato(s.rir)})`).join('; ') || 'Solo calentamiento'}
            </Link></li>
          ))}
        </ul>
      </Seccion>
      <Seccion titulo="Datos del ejercicio">
        {editar ? <FormEjercicio inicial={e} onListo={() => setEditar(false)} /> : (
          <div className="flex gap-x-6">
            <button type="button" className="enlace" onClick={() => setEditar(true)}>Editar</button>
            <button type="button" className="enlace" onClick={() => void db.ejercicios.update(e.id, { archivado: !e.archivado })}>{e.archivado ? 'Recuperar' : 'Archivar'}</button>
          </div>
        )}
      </Seccion>
    </Pantalla>
  );
}

function FormEjercicio({ inicial, onListo }: { inicial: Ejercicio; onListo?: () => void }) {
  const navegar = useNavigate();
  const avisar = useAviso();
  const [e, setE] = useState(inicial);
  const [inc, setInc] = useState<number | undefined>(inicial.incrementoKg);
  const [error, setError] = useState<string>();
  const factor = (m: Musculo) => e.musculos.find((x) => x.musculo === m)?.factor ?? 0;
  const guardar = async () => {
    const nombre = e.nombre.trim();
    if (!nombre) return setError('Escribe el nombre.');
    if (!e.musculos.some((m) => m.factor === 1)) return setError('Marca al menos un músculo directo.');
    if (inc === undefined) return setError('Escribe el incremento. Usa 0 si no lleva peso.');
    if ((await db.ejercicios.toArray()).some((x) => x.id !== e.id && x.nombre.toLowerCase() === nombre.toLowerCase())) return setError('Ya existe un ejercicio con ese nombre.');
    const id = e.id || nuevoId();
    const { notas, ...resto } = e;
    await db.ejercicios.put({ ...resto, id, nombre, incrementoKg: inc, ...(notas?.trim() ? { notas: notas.trim() } : {}) });
    avisar({ texto: 'Ejercicio guardado' });
    if (onListo) onListo(); else navegar('/entrenar/ejercicios');
  };
  return (
    <form className="space-y-3 py-4 text-tinta" onSubmit={(ev) => { ev.preventDefault(); void guardar(); }}>
      <Etiqueta texto="Nombre"><input className="campo" value={e.nombre} onChange={(x) => setE({ ...e, nombre: x.target.value })} /></Etiqueta>
      <Etiqueta texto="Tipo de carga">
        <select className="campo" value={e.carga} onChange={(x) => setE({ ...e, carga: x.target.value as Ejercicio['carga'] })}>
          <option value="externa">Barra, máquina o polea</option><option value="por_mancuerna">Mancuernas (peso de cada una)</option><option value="corporal">Peso corporal</option>
        </select>
      </Etiqueta>
      <CampoNumero etiqueta="Incremento al progresar (kg)" valor={inc} onChange={setInc} ayuda="Usa 0 si no lleva peso." />
      <fieldset>
        <legend className="text-sm font-medium">Músculos</legend>
        <ul>
          {LISTA_MUSCULOS.map((m) => (
            <li key={m}><label className="flex min-h-13 items-center justify-between gap-3">{MUSCULOS[m]}
              <select className="campo w-36" value={factor(m)} onChange={(x) => {
                const f = Number(x.target.value);
                const resto = e.musculos.filter((y) => y.musculo !== m);
                setE({ ...e, musculos: f ? [...resto, { musculo: m, factor: f as 1 | 0.5 }] : resto });
              }}><option value={0}>No</option><option value={1}>Directo</option><option value={0.5}>Indirecto</option></select>
            </label></li>
          ))}
        </ul>
      </fieldset>
      <Etiqueta texto="Notas"><textarea className="campo h-20 py-2" value={e.notas ?? ''} onChange={(x) => setE({ ...e, notas: x.target.value })} /></Etiqueta>
      {error && <p role="alert" className="text-rojo">{error}</p>}
      <div className="flex gap-2"><button className="boton">Guardar ejercicio</button>
        {onListo && <button type="button" className="boton-sec" onClick={onListo}>Cancelar</button>}</div>
    </form>
  );
}
