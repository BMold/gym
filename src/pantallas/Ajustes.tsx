import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAviso } from '../componentes/Aviso';
import { descargar } from '../componentes/descargar';
import { CampoNumero, Confirmar } from '../componentes/Formulario';
import { Pantalla, Plegable, Seccion } from '../componentes/Pantalla';
import { guardarConfig, leerConfig } from '../datos/acciones';
import { protegerDatos, type EstadoAlmacenamiento } from '../datos/almacenamiento';
import { db } from '../datos/db';
import { borrarTodo, crearRespaldo, leerRespaldo, restaurar, type Respaldo } from '../datos/respaldo';
import { CONFIG_INICIAL, type Config } from '../dominio/config';
import { fechaLarga, fechaLocal } from '../dominio/fechas';

const mensajes: Record<EstadoAlmacenamiento, string> = {
  protegido: 'Protegidos. Chrome no los borrará para liberar espacio.',
  sin_proteger: 'Sin proteger. Chrome podría borrarlos si falta espacio. Instala la app en la pantalla de inicio y vuelve a intentarlo.',
  no_disponible: 'Este navegador no permite proteger los datos.',
};

export function Ajustes() {
  const [estado, setEstado] = useState<EstadoAlmacenamiento>();
  const config = useLiveQuery(leerConfig);
  useEffect(() => { void protegerDatos().then(setEstado); }, []);
  return (
    <Pantalla titulo="Ajustes">
      <CopiaSeguridad />
      <Seccion titulo="Datos en este celular">
        <p>{estado ? mensajes[estado] : 'Comprobando…'}</p>
        {estado === 'sin_proteger' && <button type="button" className="boton-sec mt-3" onClick={() => void protegerDatos().then(setEstado)}>Proteger datos</button>}
        <p className="mt-3 break-all">Dirección de la app: {location.host}{location.pathname}</p>
        <p>Los datos están ligados a esta dirección. Si cambia, expórtalos antes.</p>
      </Seccion>
      {config && <FormConfig inicial={config} />}
      <div className="mt-2"><Plegable titulo="Borrar datos">
        <p>Borra entrenamientos, comidas, medidas y fotos, y vuelve a la rutina de ejemplo.</p>
        <Confirmar texto="Borrar todos los datos" pregunta="Se borrará todo, fotos incluidas. Solo podrás recuperarlo con una copia de seguridad." accion="Borrar todo" onConfirmar={() => borrarTodo(db)} />
      </Plegable></div>
    </Pantalla>
  );
}

function CopiaSeguridad() {
  const avisar = useAviso();
  const [listo, setListo] = useState<Respaldo>();
  const [error, setError] = useState<string>();
  const ultimo = useLiveQuery(async () => (await db.ajustes.get('ultimoRespaldo'))?.valor as string | undefined);
  const exportar = async () => {
    const r = await crearRespaldo(db);
    const hoy = fechaLocal();
    descargar(new Blob([JSON.stringify(r)], { type: 'application/json' }), `progreso-${hoy}.json`);
    await db.ajustes.put({ clave: 'ultimoRespaldo', valor: hoy });
    avisar({ texto: 'Copia descargada' });
  };
  return (
    <Seccion titulo="Copia de seguridad">
      <p>{ultimo ? `Última: ${fechaLarga(ultimo).toLowerCase()}.` : 'Todavía no has hecho ninguna.'} Guarda el archivo fuera del celular, por ejemplo en Drive. Las fotos se exportan aparte, en Progreso.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="boton" onClick={() => void exportar()}>Exportar datos</button>
        <label className="boton-sec cursor-pointer has-focus-visible:outline-3">Importar datos
          <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            setListo(undefined);
            setError(undefined);
            if (f) void f.text().then((t) => setListo(leerRespaldo(t))).catch((x: unknown) => setError(x instanceof Error ? x.message : String(x)));
          }} /></label>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg border-2 border-rojo bg-white p-3 text-tinta">{error} Tus datos no cambiaron.</p>}
      {listo && (
        <div className="mt-3 rounded-lg border-2 border-tinta bg-white p-4 text-tinta">
          <p>El archivo tiene {listo.datos.sesiones.length} entrenamientos, {listo.datos.comidas.length} comidas y {listo.datos.mediciones.length} mediciones. Reemplazará todos los datos actuales, menos las fotos.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="boton" onClick={() => void restaurar(db, listo).then(() => { setListo(undefined); avisar({ texto: 'Datos importados' }); })}>Reemplazar datos</button>
            <button type="button" className="boton-sec" onClick={() => setListo(undefined)}>Cancelar</button>
          </div>
        </div>
      )}
    </Seccion>
  );
}

const CAMPOS: [keyof Config, string][] = [
  ['protMinPorKg', 'Proteína mínima (g por kg)'], ['protMaxPorKg', 'Proteína máxima (g por kg)'],
  ['ritmoMin', 'Subida mínima (% semanal)'], ['ritmoMax', 'Subida máxima (% semanal)'],
  ['seriesReferencia', 'Series por músculo a la semana'], ['ajusteKcal', 'Ajuste de calorías (kcal)'],
];

function FormConfig({ inicial }: { inicial: Config }) {
  const avisar = useAviso();
  const [c, setC] = useState<Record<keyof Config, number | undefined>>(inicial);
  const error = CAMPOS.some(([k]) => c[k] === undefined) ? 'Completa todos los valores.'
    : c.protMinPorKg! > c.protMaxPorKg! || c.ritmoMin! > c.ritmoMax! ? 'Un mínimo supera a su máximo.' : undefined;
  return (
    <div className="mt-6"><Plegable titulo="Valores de referencia">
      <p>Los usa la app para sus guías y sugerencias.</p>
      <form className="mt-2" onSubmit={(e) => { e.preventDefault(); if (!error) void guardarConfig(c as Config).then(() => avisar({ texto: 'Valores guardados' })); }}>
        <div className="grid grid-cols-2 items-end gap-3">{CAMPOS.map(([k, n]) => <CampoNumero key={k} etiqueta={n} valor={c[k]} onChange={(v) => setC((x) => ({ ...x, [k]: v }))} />)}</div>
        {error && <p role="alert" className="mt-2 text-rojo">{error}</p>}
        <div className="mt-3 flex flex-wrap gap-2"><button className="boton" disabled={!!error}>Guardar valores</button>
          <button type="button" className="enlace px-2" onClick={() => setC(CONFIG_INICIAL)}>Usar los iniciales</button></div>
      </form>
    </Plegable></div>
  );
}
