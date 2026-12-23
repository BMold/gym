import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useAviso } from '../componentes/Aviso';
import { descargar } from '../componentes/descargar';
import { Confirmar, Etiqueta } from '../componentes/Formulario';
import { Seccion } from '../componentes/Pantalla';
import { useHoy } from '../componentes/useHoy';
import { db } from '../datos/db';
import { guardarFoto } from '../datos/fotos';
import { crearRespaldoFotos, restaurarFotos } from '../datos/respaldo';
import { fechaLarga } from '../dominio/fechas';
import type { Foto } from '../dominio/tipos';

const POSES: Record<Foto['pose'], string> = { frente: 'Frente', lado: 'Lado', espalda: 'Espalda' };

function Imagen({ foto }: { foto: Foto }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(foto.imagen);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [foto]);
  return url ? <img src={url} alt={`${POSES[foto.pose]}, ${fechaLarga(foto.fecha)}`} className="aspect-[3/4] w-full rounded bg-linea object-contain" /> : <div className="aspect-[3/4] w-full bg-linea" />;
}

export function Fotos() {
  const hoy = useHoy();
  const avisar = useAviso();
  const [pose, setPose] = useState<Foto['pose']>('frente');
  const [fecha, setFecha] = useState(hoy);
  const [izq, setIzq] = useState<string>();
  const [der, setDer] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const fotos = useLiveQuery(async () => (await db.fotos.orderBy('fecha').toArray()).filter((f) => f.pose === pose), [pose]);
  const total = useLiveQuery(() => db.fotos.count());
  if (!fotos) return null;
  const a = fotos.find((f) => f.id === izq) ?? fotos[0];
  const b = fotos.find((f) => f.id === der) ?? fotos.at(-1);
  const con = async (tarea: () => Promise<string>) => {
    setOcupado(true);
    try { avisar({ texto: await tarea() }); } catch (e) { avisar({ texto: e instanceof Error ? e.message : String(e), error: true }); } finally { setOcupado(false); }
  };
  const elegir = (texto: string, valor: Foto, cambiar: (id: string) => void) => (
    <div className="space-y-2">
      <Etiqueta texto={texto}><select className="campo px-1" value={valor.id} onChange={(e) => cambiar(e.target.value)}>{fotos.map((f) => <option key={f.id} value={f.id}>{f.fecha}</option>)}</select></Etiqueta>
      <Imagen foto={valor} />
    </div>
  );

  return (
    <>
      <Seccion titulo="Comparar">
        <div className="my-2"><Etiqueta texto="Pose"><select className="campo" value={pose} onChange={(e) => { setPose(e.target.value as Foto['pose']); setIzq(undefined); setDer(undefined); }}>
          {Object.entries(POSES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Etiqueta></div>
        {a && b ? <div className="grid grid-cols-2 gap-2">{elegir('Antes', a, setIzq)}{elegir('Después', b, setDer)}</div>
          : <p>No hay fotos en esta pose. Añade una abajo.</p>}
        {b && <Confirmar texto="Borrar la foto de la derecha" pregunta={`Se borrará la foto del ${fechaLarga(b.fecha).toLowerCase()}. No se puede deshacer.`} accion="Borrar foto"
          onConfirmar={() => db.fotos.delete(b.id).then(() => setDer(undefined))} />}
      </Seccion>
      <Seccion titulo="Añadir foto">
        <div className="mt-2 space-y-3">
          <Etiqueta texto="Fecha"><input type="date" className="campo" max={hoy} value={fecha} onChange={(e) => { if (e.target.value) setFecha(e.target.value); }} /></Etiqueta>
          <label className="boton w-full cursor-pointer has-focus-visible:outline-3">{ocupado ? 'Procesando…' : `Elegir foto de ${POSES[pose].toLowerCase()}`}
            <input type="file" accept="image/*" className="sr-only" disabled={ocupado} onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void con(async () => { setDer((await guardarFoto(f, fecha, pose)).id); return 'Foto guardada'; });
            }} /></label>
          <p>Las fotos se quedan en este celular, reducidas a 1600 px.</p>
        </div>
      </Seccion>
      <Seccion titulo="Copia de las fotos">
        <p>Va en un archivo aparte del respaldo normal, porque pesa mucho más.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="boton-sec" disabled={ocupado || !total} onClick={() => void con(async () => {
            descargar(await crearRespaldoFotos(db), `progreso-fotos-${hoy}.json`);
            return `Archivo con ${total} fotos descargado`;
          })}>Exportar fotos</button>
          <label className="boton-sec cursor-pointer has-focus-visible:outline-3">Importar fotos
            <input type="file" accept=".json,application/json" className="sr-only" disabled={ocupado} onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void con(async () => `${await restaurarFotos(db, await f.text())} fotos importadas`);
            }} /></label>
        </div>
      </Seccion>
    </>
  );
}
