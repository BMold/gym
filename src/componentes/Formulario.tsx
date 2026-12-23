import { useId, useState, type ReactNode } from 'react';
import { formato, leerNumero, redondear } from '../dominio/numeros';

export function Etiqueta({ texto, children }: { texto: string; children: ReactNode }) {
  return <label className="block text-sm font-medium text-tinta">{texto}<div className="mt-1 text-base font-normal">{children}</div></label>;
}

const mostrar = (n: number | undefined) => (n === undefined ? '' : formato(n, 2));

/** Texto numérico con coma o punto. Informa undefined mientras no haya un número válido. */
function useTextoNumero(valor: number | undefined, onChange: (n: number | undefined) => void) {
  const [texto, setTexto] = useState(mostrar(valor));
  const leido = leerNumero(texto);
  const [visto, setVisto] = useState(valor);
  if (valor !== visto) { // el valor cambió desde fuera (botones, reescalado)
    setVisto(valor);
    if (valor !== leido) setTexto(mostrar(valor));
  }
  return {
    texto,
    invalido: texto !== '' && (leido === undefined || leido < 0),
    escribir: (t: string) => {
      setTexto(t);
      const n = leerNumero(t);
      const v = n !== undefined && n >= 0 ? n : undefined;
      setVisto(v);
      onChange(v);
    },
  };
}

interface NumeroProps { etiqueta: string; valor: number | undefined; onChange: (n: number | undefined) => void; ayuda?: string }

export function CampoNumero({ etiqueta, valor, onChange, ayuda }: NumeroProps) {
  const t = useTextoNumero(valor, onChange);
  return (
    <Etiqueta texto={etiqueta}>
      <input className="campo" inputMode="decimal" autoComplete="off" value={t.texto} aria-invalid={t.invalido || undefined}
        onFocus={(e) => e.target.select()} onChange={(e) => t.escribir(e.target.value)} />
      {ayuda && <span className="mt-1 block text-sm text-gris">{ayuda}</span>}
    </Etiqueta>
  );
}

/** Número con botones grandes para ajustar sin teclado. */
export function Paso({ etiqueta, valor, onChange, paso, min = 0 }: NumeroProps & { paso: number; min?: number }) {
  const id = useId();
  const t = useTextoNumero(valor, onChange);
  const mover = (d: number) => onChange(Math.max(min, redondear((valor ?? 0) + d, 2)));
  const boton = 'grid h-14 w-13 shrink-0 min-[400px]:w-16 place-items-center rounded-lg bg-azul text-3xl font-bold text-white active:brightness-90';
  return (
    <div className="grid items-center gap-x-2 gap-y-1 min-[350px]:grid-cols-[6.25rem_1fr]">
      <label htmlFor={id} className="font-medium">{etiqueta}</label>
      <div className="flex gap-1.5">
        <button type="button" className={boton} aria-label={`Menos ${etiqueta}`} onClick={() => mover(-paso)}>−</button>
        <input id={id} className="campo h-14 min-w-0 px-1 text-center text-2xl font-bold tabular-nums" inputMode="decimal" autoComplete="off"
          value={t.texto} aria-invalid={t.invalido || undefined} onFocus={(e) => e.target.select()} onChange={(e) => t.escribir(e.target.value)} />
        <button type="button" className={boton} aria-label={`Más ${etiqueta}`} onClick={() => mover(paso)}>+</button>
      </div>
    </div>
  );
}

/** RIR con un toque. Muestra también el valor actual si no está en la escala (p. ej. 1,5). */
export function EscalaRir({ valor, onChange }: { valor: number | undefined; onChange: (n: number) => void }) {
  const nombre = useId();
  const escala = [0, 1, 2, 3, 4, 5];
  if (valor !== undefined && !escala.includes(valor)) escala.push(valor);
  return (
    <fieldset>
      <legend className="font-medium">¿Cuántas más podías hacer? <span className="font-normal text-gris">(RIR)</span></legend>
      <div className="mt-1 flex gap-1.5">
        {escala.sort((a, b) => a - b).map((n) => (
          <label key={n} className="grid h-14 flex-1 cursor-pointer place-items-center rounded-lg border border-gris/60 bg-white text-xl font-bold tabular-nums has-checked:border-azul has-checked:bg-azul has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-amarillo">
            <input type="radio" className="sr-only" name={nombre} aria-label={`RIR ${formato(n)}`} checked={valor === n} onChange={() => onChange(n)} />{formato(n)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Pide confirmar en el mismo lugar antes de una acción que no se puede deshacer. */
export function Confirmar({ texto, pregunta, accion, onConfirmar, clase = 'enlace text-rojo' }: {
  texto: string; pregunta: string; accion: string; onConfirmar: () => unknown; clase?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) return <button type="button" className={clase} onClick={() => setAbierto(true)}>{texto}</button>;
  return (
    <div role="alertdialog" aria-label={pregunta} className="my-2 w-full rounded-lg border-2 border-rojo bg-white p-4 text-tinta">
      <p>{pregunta}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="boton bg-rojo text-white" onClick={() => { setAbierto(false); void onConfirmar(); }}>{accion}</button>
        <button type="button" autoFocus className="boton-sec" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
    </div>
  );
}

export function Copiar({ texto, children, clase = 'boton' }: { texto: string; children: ReactNode; clase?: string }) {
  const [estado, setEstado] = useState<'copiado' | 'fallo'>();
  return (
    <>
      <button type="button" className={clase} onClick={() => {
        navigator.clipboard.writeText(texto).then(() => setEstado('copiado'), () => setEstado('fallo'));
        setTimeout(() => setEstado((e) => (e === 'copiado' ? undefined : e)), 2500);
      }}>{estado === 'copiado' ? 'Copiado' : children}</button>
      {estado === 'fallo' && (
        <Etiqueta texto="No se pudo copiar solo. Mantén presionado el texto para copiarlo:">
          <textarea readOnly className="campo h-40 py-2" value={texto} onFocus={(e) => e.target.select()} />
        </Etiqueta>
      )}
    </>
  );
}

/** Cuadro para pegar la respuesta de la IA. Conserva el texto si algo falla. */
export function PegarRespuesta({ texto, setTexto, error, onLeer }: { texto: string; setTexto: (t: string) => void; error?: string | undefined; onLeer: (t: string) => void }) {
  const [sinPermiso, setSinPermiso] = useState(false);
  const [aMano, setAMano] = useState(texto !== '');
  return (
    <div className="space-y-3">
      <button type="button" className="boton w-full" onClick={() => {
        navigator.clipboard.readText().then((t) => { setSinPermiso(false); setTexto(t); onLeer(t); }, () => setSinPermiso(true));
      }}>Pegar respuesta</button>
      {sinPermiso && <p className="text-tinta">Chrome no dio permiso para leer el portapapeles. Pega el texto en el cuadro.</p>}
      {error && <p role="alert" className="rounded-lg border-2 border-rojo bg-white p-3 whitespace-pre-line text-tinta">{error}</p>}
      <details open={aMano || !!error || sinPermiso} onToggle={(e) => setAMano(e.currentTarget.open)}>
        <summary className="enlace cursor-pointer list-none">Pegar a mano</summary>
        <div className="space-y-3">
          <Etiqueta texto="Respuesta de Claude">
            <textarea className="campo h-40 py-2 font-mono text-sm" value={texto} onChange={(e) => setTexto(e.target.value)} />
          </Etiqueta>
          <button type="button" className="boton-sec w-full" disabled={!texto.trim()} onClick={() => onLeer(texto)}>Revisar</button>
        </div>
      </details>
    </div>
  );
}

/** Paso de una secuencia que sigue la persona, dentro y fuera de la app. */
export function PasoGuia({ n, titulo, children }: { n: number; titulo: string; children?: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.25rem_1fr] gap-x-3">
      <span className="grid size-9 place-items-center rounded-full bg-tinta font-bold text-white">{n}</span>
      <div className="min-w-0 space-y-3 pb-6"><h2 className="pt-1 text-lg">{titulo}</h2>{children}</div>
    </li>
  );
}
