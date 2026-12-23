import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAviso } from '../componentes/Aviso';
import { CampoNumero, Confirmar, Copiar, Etiqueta } from '../componentes/Formulario';
import { Pantalla, Seccion } from '../componentes/Pantalla';
import { guardarMedicion } from '../componentes/PesoRapido';
import { useHoy } from '../componentes/useHoy';
import { leerConfig } from '../datos/acciones';
import { db } from '../datos/db';
import { fechaLarga, semanaDe, sumarDias } from '../dominio/fechas';
import { estancado, fuerzaPorSesion } from '../dominio/fuerza';
import { conSigno, formato } from '../dominio/numeros';
import { metaEn, porDia } from '../dominio/nutricion';
import { ajusteSugerido, gasto, pesoSuavizado, ritmo, vTaper } from '../dominio/peso';
import { resumenMensual } from '../dominio/resumen';
import type { Medicion } from '../dominio/tipos';
import { LISTA_MUSCULOS, MUSCULOS, volumen } from '../dominio/volumen';
import { Fotos } from './Fotos';

const Grafica = lazy(() => import('../componentes/Grafica'));
const PESTANAS = { peso: 'Peso', medidas: 'Medidas', fuerza: 'Fuerza', volumen: 'Volumen', fotos: 'Fotos', resumen: 'Resumen' };
type Pestana = keyof typeof PESTANAS;

export function Progreso() {
  const [q, setQ] = useSearchParams();
  const actual = (q.get('ver') ?? 'peso') as Pestana;
  const vistas: Record<Pestana, ReactNode> = { peso: <Peso />, medidas: <Medidas />, fuerza: <Fuerza />, volumen: <Volumen />, fotos: <Fotos />, resumen: <Resumen /> };
  return (
    <Pantalla titulo="Progreso" cabecera={
      <nav aria-label="Vistas de progreso" className="-mx-1 mt-4 grid grid-cols-3 gap-1">
        {Object.entries(PESTANAS).map(([k, n]) => (
          <button key={k} type="button" aria-current={k === actual ? 'page' : undefined} onClick={() => setQ({ ver: k }, { replace: true })}
            className="min-h-11 rounded-lg font-medium aria-[current=page]:bg-white aria-[current=page]:font-bold aria-[current=page]:text-azul">{n}</button>
        ))}
      </nav>}>
      {vistas[actual] ?? vistas.peso}
    </Pantalla>
  );
}

function Dato({ nombre, valor, nota }: { nombre: string; valor: string; nota?: string | undefined }) {
  return (
    <div className="border-b border-linea py-3 last:border-0">
      <dt>{nombre}</dt><dd className="text-xl font-bold text-tinta">{valor}</dd>{nota && <dd>{nota}</dd>}
    </div>
  );
}

function Peso() {
  const hoy = useHoy();
  const [dias, setDias] = useState(90);
  const d = useLiveQuery(async () => ({
    med: (await db.mediciones.orderBy('fecha').toArray()).filter((m) => m.pesoKg !== undefined),
    comida: porDia(await db.comidas.toArray()), config: await leerConfig(), meta: metaEn(await db.metas.toArray(), hoy),
  }), [hoy]);
  if (!d) return null;
  const { med, config: c } = d;
  const visibles = med.filter((m) => !dias || m.fecha > sumarDias(hoy, -dias));
  const suave = pesoSuavizado(med, hoy);
  const r = ritmo(med, hoy);
  const g = gasto(med, d.comida, sumarDias(hoy, -1));
  const ajuste = d.meta && ajusteSugerido(med, hoy, c, d.meta.desde);
  return (
    <>
      <Seccion titulo="Peso en el tiempo">
        {!med.length ? <p>Sin datos. Registra tu peso abajo; con 3 mediciones en una semana aparecerá la media.</p> : (
          <>
            <div className="mt-2 max-w-52"><Etiqueta texto="Periodo"><select className="campo" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              <option value={30}>Últimos 30 días</option><option value={90}>Últimos 90 días</option><option value={365}>Último año</option><option value={0}>Todo</option>
            </select></Etiqueta></div>
            {visibles.length ? <Suspense><Grafica nombre="Peso (kg)" unidad="kg" puntos={visibles.map((m) => ({ fecha: m.fecha, valor: m.pesoKg, suave: pesoSuavizado(med, m.fecha) }))} /></Suspense>
              : <p className="mt-2">No hay mediciones en este periodo.</p>}
          </>
        )}
      </Seccion>
      <Seccion titulo="Cómo vas">
        <dl>
          <Dato nombre="Media de 7 días" valor={suave ? `${formato(suave)} kg` : 'Faltan datos'} nota={suave ? undefined : 'Necesita 3 mediciones en los últimos 7 días.'} />
          <Dato nombre="Ritmo semanal" valor={r === undefined ? 'Faltan datos' : `${conSigno(r, 2)} %`} nota={r === undefined
            ? 'Necesita 3 mediciones en cada una de las últimas dos semanas.'
            : `${r < c.ritmoMin ? 'Por debajo de' : r > c.ritmoMax ? 'Por encima de' : 'Dentro de'} tu rango: ${formato(c.ritmoMin, 2)} a ${formato(c.ritmoMax, 2)} %.`} />
          <Dato nombre="Gasto diario estimado" valor={g ? `${formato(g.kcal, 0)} kcal` : 'Faltan datos'} nota={g
            ? `Según 14 días: ${g.diasConComida} con comida y ${conSigno(g.cambioKg)} kg.` : 'Necesita 14 días con peso regular y comida registrada en al menos 12.'} />
        </dl>
        {ajuste !== undefined && (
          <div className="border-l-4 border-amarillo pl-3 text-tinta">
            <p>Llevas dos semanas fuera del rango. Sugerencia: {conSigno(ajuste, 0)} kcal al día. Tú decides.</p>
            <Link className="enlace" to="/comida/metas">Revisar metas</Link>
          </div>
        )}
      </Seccion>
      <FormMedicion campos={['pesoKg']} titulo="Registrar peso" />
      <ListaMediciones />
    </>
  );
}

type Medida = Exclude<keyof Medicion, 'id' | 'fecha'>;
const MEDIDAS: Record<Medida, string> = { pesoKg: 'Peso', cinturaCm: 'Cintura', hombrosCm: 'Hombros', pechoCm: 'Pecho', brazoCm: 'Brazo', musloCm: 'Muslo' };
const DE_CINTA: Medida[] = ['cinturaCm', 'hombrosCm', 'pechoCm', 'brazoCm', 'musloCm'];

function FormMedicion({ campos, titulo }: { campos: Medida[]; titulo: string }) {
  const hoy = useHoy();
  const avisar = useAviso();
  const [fecha, setFecha] = useState(hoy);
  const [v, setV] = useState<Partial<Record<Medida, number | undefined>>>({});
  const [version, setVersion] = useState(0);
  const cambios = Object.fromEntries(campos.flatMap((c) => (v[c] ? [[c, v[c]]] : []))) as Partial<Record<Medida, number>>;
  const hay = Object.keys(cambios).length > 0;
  return (
    <Seccion titulo={titulo}>
      <form className="mt-2 space-y-3" onSubmit={(e) => {
        e.preventDefault();
        if (!hay || !fecha) return;
        void guardarMedicion(fecha, cambios).then(() => { setV({}); setVersion(version + 1); avisar({ texto: 'Medición guardada' }); });
      }}>
        <div className="grid grid-cols-2 gap-3">
          <Etiqueta texto="Fecha"><input type="date" className="campo" required max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} /></Etiqueta>
          {campos.map((c) => <CampoNumero key={`${c}${version}`} etiqueta={`${MEDIDAS[c]} (${c === 'pesoKg' ? 'kg' : 'cm'})`} valor={v[c]} onChange={(n) => setV((x) => ({ ...x, [c]: n }))} />)}
        </div>
        {campos.length > 1 && <p>Llena solo las que hayas medido.</p>}
        <button className="boton w-full" disabled={!hay}>Guardar medición</button>
      </form>
    </Seccion>
  );
}

function ListaMediciones() {
  const med = useLiveQuery(() => db.mediciones.orderBy('fecha').reverse().toArray());
  const [n, setN] = useState(5);
  if (!med?.length) return null;
  return (
    <Seccion titulo="Mediciones guardadas">
      <p>Para corregir una, guarda otra con la misma fecha.</p>
      <ul className="divide-y divide-linea">
        {med.slice(0, n).map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-3">
            <span className="py-2"><span className="block font-bold text-tinta">{fechaLarga(m.fecha)}</span>
              {(Object.keys(MEDIDAS) as Medida[]).flatMap((c) => (m[c] === undefined ? [] : [`${MEDIDAS[c].toLowerCase()} ${formato(m[c])}`])).join(', ')}</span>
            <Confirmar texto="Borrar" pregunta={`¿Borrar la medición del ${fechaLarga(m.fecha).toLowerCase()}?`} accion="Borrar medición" onConfirmar={() => db.mediciones.delete(m.id)} />
          </li>
        ))}
      </ul>
      {med.length > n && <button type="button" className="enlace" onClick={() => setN(n + 20)}>Ver más</button>}
    </Seccion>
  );
}

function Medidas() {
  const [campo, setCampo] = useState<Medida | 'taper'>('taper');
  const med = useLiveQuery(() => db.mediciones.orderBy('fecha').toArray());
  if (!med) return null;
  const valor = (m: Medicion) => (campo === 'taper' ? vTaper(m) : m[campo]);
  const puntos = med.flatMap((m) => { const x = valor(m); return x === undefined ? [] : [{ fecha: m.fecha, valor: x }]; });
  const cambio = puntos.length > 1 ? puntos.at(-1)!.valor - puntos[0]!.valor : undefined;
  const dec = campo === 'taper' ? 2 : 1;
  return (
    <>
      <Seccion titulo="Medidas en el tiempo">
        <div className="mt-2 mb-3"><Etiqueta texto="Medida">
          <select className="campo" value={campo} onChange={(e) => setCampo(e.target.value as Medida)}>
            <option value="taper">V-taper (hombros / cintura)</option>{DE_CINTA.map((c) => <option key={c} value={c}>{MEDIDAS[c]}</option>)}
          </select></Etiqueta></div>
        {puntos.length ? (
          <>
            <p className="text-tinta"><span className="text-xl font-bold">{formato(puntos.at(-1)!.valor, dec)}{campo !== 'taper' && ' cm'}</span>{cambio !== undefined && `, ${conSigno(cambio, dec)} desde el inicio`}</p>
            <Suspense><Grafica nombre={campo === 'taper' ? 'Hombros / cintura' : MEDIDAS[campo]} unidad={campo === 'taper' ? '' : 'cm'} decimales={dec} puntos={puntos} /></Suspense>
          </>
        ) : <p>{campo === 'taper' ? 'Sin datos. Mide hombros y cintura el mismo día para calcularlo.' : 'Sin datos de esta medida.'}</p>}
      </Seccion>
      <FormMedicion campos={DE_CINTA} titulo="Registrar medidas" />
      <ListaMediciones />
    </>
  );
}

function Fuerza() {
  const [elegido, setElegido] = useState('');
  const d = useLiveQuery(async () => {
    const porEj = Map.groupBy(await db.series.toArray(), (s) => s.ejercicioId);
    return (await db.ejercicios.toArray()).flatMap((e) => {
      const puntos = fuerzaPorSesion(porEj.get(e.id) ?? []);
      return puntos.length ? [{ e, puntos, estancado: estancado(puntos) }] : [];
    }).sort((a, b) => a.e.nombre.localeCompare(b.e.nombre, 'es'));
  });
  if (!d) return null;
  if (!d.length) return <Seccion titulo="1RM estimado"><p>Sin datos. Aparecerá al registrar series con peso de hasta 12 repeticiones.</p></Seccion>;
  const actual = d.find((x) => x.e.id === elegido) ?? d[0]!;
  return (
    <>
      <Seccion titulo="1RM estimado">
        <div className="mt-2 mb-3"><Etiqueta texto="Ejercicio">
          <select className="campo" value={actual.e.id} onChange={(e) => setElegido(e.target.value)}>{d.map((x) => <option key={x.e.id} value={x.e.id}>{x.e.nombre}</option>)}</select>
        </Etiqueta></div>
        <Suspense><Grafica nombre="1RM estimado" unidad="kg" puntos={actual.puntos.map((p) => ({ fecha: p.fecha, valor: p.rm }))} /></Suspense>
        <Link className="enlace" to={`/entrenar/ejercicio/${actual.e.id}`}>Ver historial del ejercicio</Link>
      </Seccion>
      <Seccion titulo="Todos los ejercicios">
        <ul className="divide-y divide-linea">
          {d.map((x) => {
            const cambio = x.puntos.at(-1)!.rm - x.puntos[0]!.rm;
            return (
              <li key={x.e.id} className="py-2"><span className="block font-bold text-tinta">{x.e.nombre}</span>
                {formato(x.puntos.at(-1)!.rm)} kg{x.puntos.length > 1 && `, ${conSigno(cambio)} kg desde el inicio`}{x.estancado && <span className="font-bold text-tinta">. Sin mejorar en 3 sesiones</span>}</li>
            );
          })}
        </ul>
      </Seccion>
    </>
  );
}

function Volumen() {
  const hoy = useHoy();
  const [atras, setAtras] = useState(0);
  const semana = semanaDe(sumarDias(hoy, -7 * atras));
  const ini = semana[0]!, fin = semana[6]!;
  const d = useLiveQuery(async () => {
    const sesiones = await db.sesiones.where('fecha').between(ini, fin, true, true).primaryKeys();
    return {
      v: volumen(await db.series.where('sesionId').anyOf(sesiones).toArray(), await db.ejercicios.toArray()),
      ref: (await leerConfig()).seriesReferencia,
    };
  }, [ini]);
  if (!d) return null;
  const max = Math.max(d.ref * 1.25, ...Object.values(d.v));
  return (
    <Seccion titulo="Series por músculo">
      <div className="flex items-center justify-between">
        <button type="button" className="enlace" onClick={() => setAtras(atras + 1)}>Anterior</button>
        <p className="text-center text-tinta">{atras === 0 ? 'Esta semana' : `${formato(Number(ini.slice(8)))}/${ini.slice(5, 7)} al ${Number(fin.slice(8))}/${fin.slice(5, 7)}`}</p>
        <button type="button" className="enlace disabled:text-gris" disabled={atras === 0} onClick={() => setAtras(atras - 1)}>Siguiente</button>
      </div>
      <p>La línea marca la guía de {formato(d.ref)} series semanales.</p>
      <ul className="mt-3 space-y-2">
        {LISTA_MUSCULOS.map((m) => (
          <li key={m} className="grid grid-cols-[8.5rem_1fr_2.25rem] items-center gap-2 text-tinta">
            <span>{MUSCULOS[m]}</span>
            <span aria-hidden="true" className="relative h-5">
              <span className="absolute inset-y-0.5 left-0 rounded-r bg-azul" style={{ width: `${(d.v[m] / max) * 100}%` }} />
              <span className="absolute -inset-y-1 w-0.5 bg-tinta/60" style={{ left: `${(d.ref / max) * 100}%` }} />
            </span>
            <span className="text-right font-bold tabular-nums">{formato(d.v[m])}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3">Un músculo directo suma 1 por serie y uno indirecto 0,5. No cuentan calentamientos ni series con RIR mayor a 4.</p>
    </Seccion>
  );
}

function Resumen() {
  const hoy = useHoy();
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const texto = useLiveQuery(async () => resumenMensual(mes, {
    sesiones: await db.sesiones.toArray(), series: await db.series.toArray(), ejercicios: await db.ejercicios.toArray(),
    comidas: await db.comidas.toArray(), mediciones: await db.mediciones.toArray(), actividades: await db.actividades.toArray(),
  }, hoy), [mes, hoy]);
  return (
    <Seccion titulo="Resumen mensual">
      <p>Cópialo y pégalo en Claude para que analice tu mes.</p>
      <div className="my-3"><Etiqueta texto="Mes"><input type="month" className="campo" max={hoy.slice(0, 7)} value={mes} onChange={(e) => { if (/^\d{4}-\d{2}$/.test(e.target.value) && e.target.value <= hoy.slice(0, 7)) setMes(e.target.value); }} /></Etiqueta></div>
      {texto && <><Copiar texto={texto} clase="boton w-full">Copiar resumen</Copiar>
        <pre className="mt-3 rounded-lg bg-white p-3 font-sans text-sm whitespace-pre-wrap text-tinta">{texto}</pre></>}
    </Seccion>
  );
}
