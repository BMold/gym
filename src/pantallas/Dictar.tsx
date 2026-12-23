import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { CampoNumero, Copiar, Etiqueta, PasoGuia, PegarRespuesta } from '../componentes/Formulario';
import { Pantalla } from '../componentes/Pantalla';
import { useHoy } from '../componentes/useHoy';
import { nuevoId, PLAN_NUEVO } from '../datos/acciones';
import { db } from '../datos/db';
import { aDate } from '../dominio/fechas';
import type { Ejercicio, Serie, Sesion } from '../dominio/tipos';
import { leerEntrenamiento, type EntrenamientoIA } from '../ia/extractor';
import { promptEntrenamiento } from '../ia/prompts';

export function Dictar() {
  const compartido = (useLocation().state as { texto?: string } | null)?.texto ?? '';
  const [notas, setNotas] = useState('');
  const [texto, setTexto] = useState(compartido);
  const [r, setR] = useState(() => (compartido ? leerEntrenamiento(compartido) : undefined));
  const ejercicios = useLiveQuery(async () => (await db.ejercicios.toArray()).filter((e) => !e.archivado).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
  if (!ejercicios) return <Pantalla titulo="Pasar notas a registro" volver="/entrenar">{null}</Pantalla>;
  if (r?.ok) return <Pantalla titulo="Revisa el entrenamiento" volver="/entrenar"><Revisar datos={r.datos} ejercicios={ejercicios} onVolver={() => setR(undefined)} /></Pantalla>;
  return (
    <Pantalla titulo="Pasar notas a registro" volver="/entrenar">
      <ol className="pt-6">
        <PasoGuia n={1} titulo="Escribe o dicta lo que hiciste">
          <textarea aria-label="Tus notas" className="campo h-32 py-2" placeholder="Hack squat 80 kilos, 3 series de 8, me quedaban 2" value={notas} onChange={(e) => setNotas(e.target.value)} />
          {notas.trim() ? <Copiar clase="boton-sec w-full bg-white" texto={promptEntrenamiento(ejercicios.map((e) => e.nombre), notas)}>Copiar instrucciones</Copiar>
            : <button type="button" className="boton-sec w-full" disabled>Copiar instrucciones</button>}
        </PasoGuia>
        <PasoGuia n={2} titulo="Pégalas en Claude"><p className="text-gris">Cuando responda, copia su respuesta completa.</p></PasoGuia>
        <PasoGuia n={3} titulo="Vuelve y pega la respuesta"><PegarRespuesta texto={texto} setTexto={setTexto} error={r && !r.ok ? r.error : undefined} onLeer={(t) => setR(leerEntrenamiento(t))} /></PasoGuia>
      </ol>
    </Pantalla>
  );
}

interface Fila { clave: string; ejercicioId: string; dicho: string; pesoKg: number | undefined; reps: number | undefined; rir: number | undefined }
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Revisar({ datos, ejercicios, onVolver }: { datos: EntrenamientoIA; ejercicios: Ejercicio[]; onVolver: () => void }) {
  const navegar = useNavigate();
  const hoy = useHoy();
  const [fecha, setFecha] = useState(hoy);
  const [guardando, setGuardando] = useState(false);
  const [filas, setFilas] = useState<Fila[]>(() => datos.series.map((s) => ({
    clave: nuevoId(), dicho: s.ejercicio, ejercicioId: ejercicios.find((e) => igual(e.nombre, s.ejercicio))?.id ?? '', pesoKg: s.pesoKg, reps: s.reps, rir: s.rir ?? undefined,
  })));
  const cambiar = (clave: string, c: Partial<Fila>) => setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...c } : f)));
  const falta = !filas.length ? 'No quedan series' : filas.some((f) => !f.ejercicioId) ? 'Elige los ejercicios que faltan'
    : filas.some((f) => f.rir === undefined) ? 'Completa el RIR' : filas.some((f) => f.pesoKg === undefined || !f.reps || !Number.isInteger(f.reps)) ? 'Revisa peso y repeticiones' : undefined;

  const guardar = async () => {
    if (falta || guardando) return;
    setGuardando(true);
    try {
      // En días pasados se usa el mediodía: solo sirve para ordenar los entrenamientos.
      const inicio = fecha === hoy ? Date.now() : aDate(fecha).getTime() + 12 * 3_600_000;
      const cuenta = new Map<string, number>();
      for (const f of filas) cuenta.set(f.ejercicioId, (cuenta.get(f.ejercicioId) ?? 0) + 1);
      const sesion: Sesion = { id: nuevoId(), fecha, inicio, fin: inicio, nombreDia: 'Entrenamiento dictado', plan: [...cuenta].map(([ejercicioId, series]) => ({ ...PLAN_NUEVO, ejercicioId, series })) };
      const series: Serie[] = filas.map((f, i) => ({ id: nuevoId(), sesionId: sesion.id, ejercicioId: f.ejercicioId, fecha, orden: i + 1, pesoKg: f.pesoKg!, reps: f.reps!, rir: f.rir!, calentamiento: false }));
      await db.transaction('rw', db.sesiones, db.series, async () => { await db.sesiones.add(sesion); await db.series.bulkAdd(series); });
      navegar(`/entrenar/sesion/${sesion.id}`, { replace: true });
    } finally { setGuardando(false); }
  };

  return (
    <div className="space-y-4 py-4">
      {datos.sin_reconocer.length > 0 && <p className="border-l-4 border-amarillo pl-3">Claude no reconoció: {datos.sin_reconocer.join('; ')}. No se guardará.</p>}
      <Etiqueta texto="Fecha"><input type="date" className="campo" max={hoy} value={fecha} onChange={(e) => { if (e.target.value) setFecha(e.target.value); }} /></Etiqueta>
      <ol className="divide-y divide-linea border-y border-linea">
        {filas.map((f, i) => (
          <li key={f.clave} className="space-y-2 py-3">
            <Etiqueta texto={`Serie ${i + 1}`}><select className="campo aria-invalid:border-rojo" aria-invalid={!f.ejercicioId || undefined} value={f.ejercicioId} onChange={(e) => cambiar(f.clave, { ejercicioId: e.target.value })}>
              {!f.ejercicioId && <option value="">No existe: {f.dicho}</option>}{ejercicios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select></Etiqueta>
            <div className="grid grid-cols-3 gap-2">
              <CampoNumero etiqueta="Peso (kg)" valor={f.pesoKg} onChange={(pesoKg) => cambiar(f.clave, { pesoKg })} />
              <CampoNumero etiqueta="Reps" valor={f.reps} onChange={(reps) => cambiar(f.clave, { reps })} />
              <CampoNumero etiqueta={f.rir === undefined ? 'RIR (falta)' : 'RIR'} valor={f.rir} onChange={(rir) => cambiar(f.clave, { rir })} />
            </div>
            <button type="button" className="enlace text-rojo" onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))}>Quitar serie</button>
          </li>
        ))}
      </ol>
      <button type="button" className="boton w-full" disabled={!!falta || guardando} onClick={() => void guardar()}>{falta ?? 'Guardar entrenamiento'}</button>
      <button type="button" className="enlace" onClick={onVolver}>Volver al texto pegado</button>
    </div>
  );
}
