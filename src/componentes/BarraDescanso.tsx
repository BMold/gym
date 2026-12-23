import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { empezarDescanso, quitarDescanso, type Descanso } from '../datos/acciones';
import { db } from '../datos/db';

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Se calcula con la hora de inicio, así sigue bien aunque se apague la pantalla. */
export function BarraDescanso() {
  const descanso = useLiveQuery(async () => (await db.ajustes.get('descanso'))?.valor as Descanso | undefined);
  const [ahora, setAhora] = useState(Date.now());
  const vibrado = useRef(0);
  const restante = descanso ? Math.ceil(descanso.seg - (ahora - descanso.inicio) / 1000) : 0;

  useEffect(() => {
    if (!descanso) return;
    const actualizar = () => setAhora(Date.now());
    actualizar();
    const t = setInterval(actualizar, 250);
    document.addEventListener('visibilitychange', actualizar);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', actualizar); };
  }, [descanso]);

  useEffect(() => {
    if (!descanso || restante > 0 || vibrado.current === descanso.inicio) return;
    vibrado.current = descanso.inicio;
    if (restante > -5) navigator.vibrate?.([200, 100, 200]);
  }, [descanso, restante]);

  if (!descanso || restante < -300) return null;
  const listo = restante <= 0;
  return (
    <div className={`mx-auto flex max-w-xl items-center gap-2 py-1 pr-2 pl-5 ${listo ? 'bg-amarillo text-tinta' : 'bg-tinta text-white'}`}>
      <p className="flex-1" role="timer">
        {listo ? <span className="font-bold">Descanso terminado</span> : <>Descanso <span className="ml-1 text-2xl font-bold tabular-nums">{reloj(Math.min(restante, descanso.seg))}</span></>}
      </p>
      {!listo && <button type="button" className="min-h-12 px-3" onClick={() => void db.ajustes.put({ clave: 'descanso', valor: { ...descanso, seg: descanso.seg + 30 } })}>+30 s</button>}
      {listo && <button type="button" className="min-h-12 px-3" onClick={() => void empezarDescanso(60)}>1 min más</button>}
      <button type="button" className="min-h-12 px-3 font-bold" onClick={() => void quitarDescanso()}>{listo ? 'Cerrar' : 'Omitir'}</button>
    </div>
  );
}
