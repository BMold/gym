import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAviso } from '../componentes/Aviso';
import { Confirmar, EscalaRir, Etiqueta, Paso } from '../componentes/Formulario';
import { Icono } from '../componentes/Icono';
import { Pantalla } from '../componentes/Pantalla';
import { SelectorEjercicio } from '../componentes/SelectorEjercicio';
import { borrarSesion, empezarDescanso, guardarSerie, PLAN_NUEVO, seriesAnteriores, sustituir, terminarSesion } from '../datos/acciones';
import { db } from '../datos/db';
import { fechaLarga } from '../dominio/fechas';
import { formato } from '../dominio/numeros';
import { sugerir, type SerieSugerida } from '../dominio/progresion';
import type { Ejercicio, EjercicioDeSesion, Serie, Sesion } from '../dominio/tipos';

const textoSerie = (s: Pick<Serie, 'pesoKg' | 'reps' | 'rir'>, corporal: boolean) =>
  `${corporal ? (s.pesoKg ? `+${formato(s.pesoKg, 2)} kg × ` : '') : `${formato(s.pesoKg, 2)} kg × `}${s.reps}${corporal && !s.pesoKg ? ' reps' : ''}, RIR ${formato(s.rir)}`;

export function SesionPantalla() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const [elegido, setElegido] = useState<string>();
  const [anadir, setAnadir] = useState(false);
  const d = useLiveQuery(async () => ({
    sesion: await db.sesiones.get(id),
    series: (await db.series.where('sesionId').equals(id).toArray()).sort((a, b) => a.orden - b.orden),
    ejercicios: new Map((await db.ejercicios.toArray()).map((e) => [e.id, e])),
  }), [id]);
  if (!d) return <Pantalla titulo="Entrenamiento" volver="/entrenar">{null}</Pantalla>;
  const { sesion, series, ejercicios } = d;
  if (!sesion) return <Pantalla titulo="Entrenamiento" volver="/entrenar"><p className="py-5">Este entrenamiento ya no existe.</p></Pantalla>;

  const abierta = sesion.fin === undefined;
  const hechas = (e: EjercicioDeSesion) => series.filter((s) => s.ejercicioId === e.ejercicioId && !s.calentamiento).length;
  const pendiente = sesion.plan.find((e) => !e.saltado && hechas(e) < e.series);
  const activo = abierta ? (elegido ?? pendiente?.ejercicioId) : undefined;
  const minutos = sesion.fin ? Math.round((sesion.fin - sesion.inicio) / 60000) : 0;

  return (
    <Pantalla titulo={sesion.nombreDia} volver="/entrenar"
      cabecera={abierta ? sesion.plan.length > 0 && (
        <div className="mt-2 flex items-center gap-3">
          <div aria-hidden="true" className="flex flex-1 gap-1">{sesion.plan.map((e) => (
            <span key={e.ejercicioId} className="h-2 flex-1 overflow-hidden rounded-full bg-white/30"><span className="block h-full bg-amarillo" style={{ width: `${e.saltado ? 0 : Math.min(100, (hechas(e) / e.series) * 100)}%` }} /></span>
          ))}</div>
          <p className="font-bold tabular-nums">{sesion.plan.filter((e) => !e.saltado && hechas(e) >= e.series).length} de {sesion.plan.filter((e) => !e.saltado).length}<span className="sr-only"> ejercicios completos</span></p>
        </div>
      ) : <p className="mt-1">{fechaLarga(sesion.fecha)}{minutos > 0 && `, ${minutos} min`}</p>}>
      <ol className="space-y-2 pt-3">
        {sesion.plan.map((e, i) => {
          const ejercicio = ejercicios.get(e.ejercicioId);
          if (!ejercicio) return null;
          const propias = series.filter((s) => s.ejercicioId === e.ejercicioId);
          return (
            <li key={e.ejercicioId} className={activo === e.ejercicioId ? '-mx-3 rounded-xl bg-white p-4' : 'rounded-xl bg-white px-4 py-1'}>
              {activo === e.ejercicioId ? (
                <Activo sesion={sesion} indice={i} plan={e} ejercicio={ejercicio} series={propias}
                  onGuardada={() => { if (hechas(e) + 1 >= e.series) setElegido(undefined); else setElegido(e.ejercicioId); }}
                  onSoltar={() => setElegido(undefined)} onElegir={setElegido} />
              ) : (
                <>
                  <button type="button" disabled={!abierta} onClick={() => setElegido(e.ejercicioId)} className="flex min-h-12 w-full items-center justify-between gap-3 text-left">
                    <span className={`font-bold ${e.saltado ? 'text-gris line-through' : ''}`}>{ejercicio.nombre}</span>
                    {hechas(e) >= e.series
                      ? <span className="grid size-7 shrink-0 place-items-center rounded-full bg-azul text-white"><Icono nombre="hecho" clase="size-4" /><span className="sr-only">Completo</span></span>
                      : <span className="shrink-0 text-gris">{e.saltado && hechas(e) === 0 ? 'Saltado' : hechas(e) ? `${hechas(e)} de ${e.series} series` : `${e.series} series`}</span>}
                  </button>
                  <ListaSeries series={propias} ejercicio={ejercicio} />
                </>
              )}
            </li>
          );
        })}
      </ol>

      {abierta && !pendiente && sesion.plan.length > 0 && <p className="pt-5 text-lg font-bold">Completaste todo lo previsto. Ya puedes terminar.</p>}
      {abierta && sesion.plan.length === 0 && <p className="py-5 text-gris">Añade el primer ejercicio para empezar.</p>}

      <div className="space-y-3 py-5">
        {abierta && (anadir ? (
          <SelectorEjercicio excluir={sesion.plan.map((e) => e.ejercicioId)} onCancelar={() => setAnadir(false)} onElegir={(ejercicioId) => {
            setAnadir(false);
            setElegido(ejercicioId);
            void db.sesiones.update(sesion.id, { plan: [...sesion.plan, { ejercicioId, ...PLAN_NUEVO }] });
          }} />
        ) : <button type="button" className="boton-sec w-full" onClick={() => setAnadir(true)}>Añadir ejercicio</button>)}
        <Notas key={sesion.id} sesion={sesion} />
        {abierta && series.length > 0 && (pendiente
          ? <Confirmar texto="Terminar entrenamiento" clase="boton w-full" pregunta="Aún quedan series previstas. ¿Terminar igual?" accion="Terminar" onConfirmar={() => terminarSesion(sesion.id).then(() => navegar('/'))} />
          : <button type="button" className="boton w-full" onClick={() => void terminarSesion(sesion.id).then(() => navegar('/'))}>Terminar entrenamiento</button>)}
        {!abierta && <button type="button" className="boton-sec w-full" onClick={() => void db.sesiones.where('id').equals(sesion.id).modify((s) => { delete s.fin; })}>Reabrir entrenamiento</button>}
        {series.length === 0
          ? <button type="button" className="enlace text-rojo" onClick={() => void borrarSesion(sesion.id).then(() => navegar('/entrenar'))}>Descartar entrenamiento</button>
          : <Confirmar texto="Borrar entrenamiento" pregunta={`Se borrará el entrenamiento con ${series.length} series. No se puede deshacer.`} accion="Borrar entrenamiento"
            onConfirmar={() => borrarSesion(sesion.id).then(() => navegar('/entrenar'))} />}
      </div>
    </Pantalla>
  );
}

function Notas({ sesion }: { sesion: Sesion }) {
  const [t, setT] = useState(sesion.notas ?? '');
  return (
    <Etiqueta texto="Notas">
      <textarea className="campo h-20 py-2" value={t} onChange={(e) => { setT(e.target.value); void db.sesiones.update(sesion.id, { notas: e.target.value }); }} />
    </Etiqueta>
  );
}

const Marca = ({ hecha, children }: { hecha: boolean; children: ReactNode }) => (
  <span className={`grid size-7 shrink-0 place-items-center rounded-full font-bold tabular-nums ${hecha ? 'bg-azul text-white' : 'border-2 border-gris/50 text-gris'}`}>{children}</span>
);

/** Una fila por serie: las hechas se tocan para corregirlas; las previstas muestran el objetivo. */
function ListaSeries({ series, ejercicio, previstas = [], anteriores = [] }: { series: Serie[]; ejercicio: Ejercicio; previstas?: SerieSugerida[]; anteriores?: Serie[] }) {
  const [editando, setEditando] = useState<string>();
  const corporal = ejercicio.carga === 'corporal';
  const hechas = series.filter((s) => !s.calentamiento).length;
  if (!series.length && !previstas.length) return null;
  const antes = (i: number) => {
    const a = anteriores[i];
    return a && <span className="shrink-0 text-sm text-gris">antes {corporal && !a.pesoKg ? '' : `${formato(a.pesoKg, 2)} × `}{a.reps}</span>;
  };
  let n = 0;
  return (
    <ol className="divide-y divide-linea">
      {series.map((s) => {
        const i = s.calentamiento ? -1 : n++;
        const nombre = s.calentamiento ? 'Calentamiento' : `Serie ${i + 1}`;
        return editando === s.id
          ? <li key={s.id}><EditarSerie serie={s} ejercicio={ejercicio} onCerrar={() => setEditando(undefined)} /></li>
          : (
            <li key={s.id}>
              <button type="button" className="flex min-h-12 w-full items-center gap-3 text-left" aria-label={`Editar ${nombre} de ${ejercicio.nombre}: ${textoSerie(s, corporal)}`} onClick={() => setEditando(s.id)}>
                <Marca hecha={!s.calentamiento}>{s.calentamiento ? 'C' : <Icono nombre="hecho" clase="size-4" />}</Marca>
                <span className="flex-1 font-bold">{textoSerie(s, corporal)}</span>
                {antes(i)}<span className="text-gris"><Icono nombre="lapiz" clase="size-5" /></span>
              </button>
            </li>
          );
      })}
      {previstas.slice(hechas).map((p, k) => (
        <li key={k} className={`flex min-h-10 items-center gap-3 ${k ? 'text-gris' : ''}`}>
          <Marca hecha={false}>{hechas + k + 1}</Marca>
          <span className="flex-1">{p.pesoKg === undefined || (corporal && !p.pesoKg) ? `${p.reps} repeticiones` : `${formato(p.pesoKg, 2)} kg × ${p.reps}`}</span>{antes(hechas + k)}
        </li>
      ))}
    </ol>
  );
}

const etiquetaPeso = (e: Ejercicio) => (e.carga === 'corporal' ? 'Lastre (kg)' : e.carga === 'por_mancuerna' ? 'Kg por mancuerna' : 'Peso (kg)');
const entero = (n: number | undefined) => n !== undefined && Number.isInteger(n) && n > 0;

function EditarSerie({ serie, ejercicio, onCerrar }: { serie: Serie; ejercicio: Ejercicio; onCerrar: () => void }) {
  const avisar = useAviso();
  const [peso, setPeso] = useState<number | undefined>(serie.pesoKg);
  const [reps, setReps] = useState<number | undefined>(serie.reps);
  const [rir, setRir] = useState<number | undefined>(serie.rir);
  const [cal, setCal] = useState(serie.calentamiento);
  return (
    <div className="my-2 space-y-3 rounded-lg border-2 border-azul p-3">
      <Paso etiqueta={etiquetaPeso(ejercicio)} valor={peso} onChange={setPeso} paso={ejercicio.incrementoKg || 1} />
      <Paso etiqueta="Repeticiones" valor={reps} onChange={setReps} paso={1} min={1} />
      <EscalaRir valor={rir} onChange={setRir} />
      <Calentamiento valor={cal} onChange={setCal} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="boton" disabled={peso === undefined || !entero(reps) || rir === undefined}
          onClick={() => void db.series.update(serie.id, { pesoKg: peso!, reps: reps!, rir: rir!, calentamiento: cal }).then(onCerrar)}>Guardar cambios</button>
        <button type="button" className="boton-sec" onClick={onCerrar}>Cancelar</button>
        <button type="button" className="enlace text-rojo" onClick={() => void db.series.delete(serie.id).then(() => {
          onCerrar();
          avisar({ texto: 'Serie borrada', deshacer: () => db.series.add(serie) });
        })}>Borrar</button>
      </div>
    </div>
  );
}

function Calentamiento({ valor, onChange }: { valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-3">
      <input type="checkbox" className="size-6 accent-azul" checked={valor} onChange={(e) => onChange(e.target.checked)} />Es calentamiento
    </label>
  );
}

function Activo({ sesion, indice, plan, ejercicio, series, onGuardada, onSoltar, onElegir }: {
  sesion: Sesion; indice: number; plan: EjercicioDeSesion; ejercicio: Ejercicio; series: Serie[];
  onGuardada: () => void; onSoltar: () => void; onElegir: (id: string) => void;
}) {
  const [cambiando, setCambiando] = useState(false);
  const anteriores = useLiveQuery(() => seriesAnteriores(ejercicio.id, sesion), [ejercicio.id, sesion.id]);
  if (!anteriores) return <h2 className="text-xl">{ejercicio.nombre}</h2>;

  const corporal = ejercicio.carga === 'corporal';
  const s = sugerir(plan, ejercicio.incrementoKg, anteriores);
  const efectivas = series.filter((x) => !x.calentamiento);
  const n = efectivas.length;
  const ultima = efectivas.at(-1);
  const objetivo = s.series[n] ?? s.series.at(-1);
  // Si hoy se cambió el peso sugerido, la siguiente serie respeta ese cambio.
  const cambioHoy = ultima && ultima.pesoKg !== s.series[n - 1]?.pesoKg;
  const peso = cambioHoy ? ultima.pesoKg : objetivo?.pesoKg ?? (corporal ? 0 : undefined);
  const previasEfectivas = anteriores.filter((x) => !x.calentamiento);
  const saltar = async (saltado: boolean) => {
    await db.sesiones.update(sesion.id, { plan: sesion.plan.map((e, i) => (i === indice ? { ...e, saltado } : e)) });
    if (saltado) onSoltar();
  };

  const consejo = s.tipo === 'primera' ? `Primera vez: elige un peso con el que te sobren unas ${formato(plan.rirObjetivo)} repeticiones.`
    : s.tipo === 'subir' ? `Llegaste al tope: sube a ${formato(s.series[0]!.pesoKg!, 2)} kg y vuelve a ${plan.repsMin} repeticiones.`
      : 'Mismo peso, busca una repetición más.';

  return (
    <div>
      <h2 className="text-2xl">{ejercicio.nombre}</h2>
      <p className="mt-1">{consejo}</p>
      {ejercicio.notas && <p className="text-gris">{ejercicio.notas}</p>}
      <div className="mt-2"><ListaSeries series={series} ejercicio={ejercicio} previstas={cambioHoy ? s.series.map((x) => ({ ...x, pesoKg: ultima.pesoKg })) : s.series} anteriores={previasEfectivas} /></div>
      <FormSerie key={`${ejercicio.id}-${series.length}`} titulo={`Serie ${n + 1}`} sesion={sesion} plan={plan} ejercicio={ejercicio}
        peso={peso} reps={objetivo?.reps ?? plan.repsMin} onGuardada={onGuardada} />
      <div className="mt-2 grid grid-cols-3 text-center font-bold text-azul">
        {plan.saltado
          ? <button type="button" className="min-h-12" onClick={() => void saltar(false)}>Incluir</button>
          : <button type="button" className="min-h-12" onClick={() => void saltar(true)}>Saltar</button>}
        <button type="button" className="min-h-12" onClick={() => setCambiando(!cambiando)}>Sustituir</button>
        <Link className="grid min-h-12 place-items-center" to={`/entrenar/ejercicio/${ejercicio.id}`}>Historial</Link>
      </div>
      {cambiando && (
        <SelectorEjercicio similarA={ejercicio} excluir={sesion.plan.map((e) => e.ejercicioId)} onCancelar={() => setCambiando(false)}
          onElegir={(nuevo) => { setCambiando(false); void sustituir(sesion.id, indice, nuevo).then(() => onElegir(nuevo)); }} />
      )}
    </div>
  );
}

function FormSerie({ titulo, sesion, plan, ejercicio, peso: pesoIni, reps: repsIni, onGuardada }: {
  titulo: string; sesion: Sesion; plan: EjercicioDeSesion; ejercicio: Ejercicio; peso: number | undefined; reps: number; onGuardada: () => void;
}) {
  const avisar = useAviso();
  const [peso, setPeso] = useState(pesoIni);
  const [reps, setReps] = useState<number | undefined>(repsIni);
  const [rir, setRir] = useState<number | undefined>(plan.rirObjetivo);
  const [cal, setCal] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const falta = peso === undefined ? 'Escribe el peso' : !entero(reps) ? 'Revisa las repeticiones' : rir === undefined ? 'Escribe el RIR' : undefined;

  const guardar = async () => {
    if (falta || guardando) return;
    setGuardando(true); // evita una serie doble al tocar dos veces
    try {
      const id = await guardarSerie(sesion, ejercicio.id, { pesoKg: peso!, reps: reps!, rir: rir!, calentamiento: cal });
      if (!cal) { await empezarDescanso(plan.descansoSeg); onGuardada(); }
      avisar({ texto: cal ? 'Calentamiento guardado' : `${titulo} guardada`, deshacer: () => db.series.delete(id) });
    } finally { setGuardando(false); }
  };

  return (
    <div className="mt-2 space-y-2 border-t-2 border-tinta pt-3">
      <Paso etiqueta={etiquetaPeso(ejercicio)} valor={peso} onChange={setPeso} paso={ejercicio.incrementoKg || 1} />
      <Paso etiqueta="Repeticiones" valor={reps} onChange={setReps} paso={1} min={1} />
      <EscalaRir valor={rir} onChange={setRir} />
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] bg-white py-2">
        <button type="button" className="boton min-h-16 w-full text-lg" disabled={!!falta || guardando} onClick={() => void guardar()}>{falta ?? (cal ? 'Guardar calentamiento' : `Guardar serie ${titulo.slice(6)}`)}</button>
      </div>
      <Calentamiento valor={cal} onChange={setCal} />
    </div>
  );
}
