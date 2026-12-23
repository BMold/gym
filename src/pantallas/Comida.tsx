import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Avance } from '../componentes/Avance';
import { useAviso } from '../componentes/Aviso';
import { EditorComida } from '../componentes/EditorComida';
import { CampoNumero, Confirmar, Copiar, Etiqueta, PasoGuia, PegarRespuesta } from '../componentes/Formulario';
import { Icono } from '../componentes/Icono';
import { Fila, Grupo, Pantalla, Seccion } from '../componentes/Pantalla';
import { useHoy } from '../componentes/useHoy';
import { guardarComida, guardarMeta, horaActual, leerConfig, nuevoId, usarGuardada } from '../datos/acciones';
import { db } from '../datos/db';
import { fechaLarga, sumarDias } from '../dominio/fechas';
import { conSigno, formato } from '../dominio/numeros';
import { metaEn, sumar, totalDe } from '../dominio/nutricion';
import { ajusteSugerido, pesoSuavizado } from '../dominio/peso';
import type { Comida as TComida, ComidaGuardada, Item } from '../dominio/tipos';
import { leerComida, type ComidaIA } from '../ia/extractor';
import { promptComida } from '../ia/prompts';

/** La fecha va en la dirección para volver al mismo día después de añadir una comida. */
function useFecha() {
  const hoy = useHoy();
  const [q] = useSearchParams();
  const f = q.get('fecha');
  const fecha = f && /^\d{4}-\d{2}-\d{2}$/.test(f) && f < hoy ? f : hoy;
  return { hoy, fecha, sufijo: fecha === hoy ? '' : `?fecha=${fecha}` };
}

const resumen = (items: Item[]) => { const t = sumar(items); return `${formato(t.kcal, 0)} kcal, ${formato(t.prot, 0)} g prot.`; };

export function Comida() {
  const { hoy, fecha, sufijo } = useFecha();
  const navegar = useNavigate();
  const avisar = useAviso();
  const [todas, setTodas] = useState(false);
  const d = useLiveQuery(async () => ({
    comidas: (await db.comidas.where('fecha').equals(fecha).toArray()).sort((a, b) => a.hora.localeCompare(b.hora)),
    guardadas: await db.comidasGuardadas.orderBy('usos').reverse().toArray(),
    meta: metaEn(await db.metas.toArray(), fecha),
  }), [fecha]);
  const ir = (n: number) => { const f = sumarDias(fecha, n); navegar(f >= hoy ? '/comida' : `/comida?fecha=${f}`, { replace: true }); };
  const t = totalDe(d?.comidas ?? []);

  return (
    <Pantalla titulo="Comida" cabecera={
      <div className="mt-2 flex items-center justify-between rounded-lg bg-white/15">
        <button type="button" aria-label="Día anterior" className="grid size-12 place-items-center" onClick={() => ir(-1)}><Icono nombre="volver" /></button>
        <p className="font-bold">{fecha === hoy ? 'Hoy' : fechaLarga(fecha)}</p>
        <button type="button" aria-label="Día siguiente" className="grid size-12 place-items-center disabled:opacity-30" disabled={fecha === hoy} onClick={() => ir(1)}><Icono nombre="sig" /></button>
      </div>}>
      {d && (
        <>
          <section className="mt-3" aria-label="Totales del día">
            {d.comidas.length === 0 && fecha !== hoy && <p className="text-gris">Sin datos en este día.</p>}
            {(d.comidas.length > 0 || d.meta) && (
              <>
                <Avance nombre="Calorías" valor={t.kcal} meta={d.meta?.kcal} unidad="kcal" />
                <Avance nombre="Proteína" valor={t.prot} meta={d.meta?.protG} unidad="g" />
              </>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-gris">{d.comidas.length > 0 && `${formato(t.carb, 0)} g carb., ${formato(t.grasa, 0)} g grasa`}</p>
              <Link className="enlace" to="/comida/metas">{d.meta ? 'Cambiar metas' : 'Definir metas'}</Link>
            </div>
          </section>
          <section className="mt-2" aria-label="Añadir comida">
            <h2 className="text-lg">Añadir comida</h2>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl bg-amarillo font-bold" to={`/comida/pegar${sufijo}`}><Icono nombre="camara" clase="size-7" />Con una foto</Link>
              <Link className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl bg-white font-bold" to={`/comida/nueva${sufijo}`}><Icono nombre="lapiz" clase="size-7" />A mano</Link>
            </div>
          </section>
          <Seccion titulo="Mis comidas">
            {!d.guardadas.length ? <p>Al guardar una comida, marca "Añadir a Mis comidas". Después la registras aquí con un toque.</p> : (
              <ul className="space-y-2">
                {d.guardadas.slice(0, todas ? undefined : 4).map((g) => (
                  <li key={g.id} className="flex overflow-hidden rounded-xl bg-white">
                    <button type="button" className="flex min-h-16 flex-1 items-center gap-3 px-4 py-2 text-left active:bg-linea/50"
                      onClick={() => void usarGuardada(g, fecha).then((deshacer) => avisar({ texto: `${g.nombre} registrada`, deshacer }))}>
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-azul text-white"><Icono nombre="mas" clase="size-5" /></span>
                      <span><span className="block font-bold text-tinta">{g.nombre}</span>{resumen(g.items)}</span>
                    </button>
                    <Link className="grid w-14 place-items-center border-l border-linea" aria-label={`Editar ${g.nombre} en Mis comidas`} to={`/comida/guardada/${g.id}`}><Icono nombre="lapiz" clase="size-5" /></Link>
                  </li>
                ))}
              </ul>
            )}
            {d.guardadas.length > 4 && <button type="button" className="enlace" onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver las ${d.guardadas.length}`}</button>}
          </Seccion>
          <Seccion titulo={fecha === hoy ? 'Lo que comiste hoy' : 'Lo que comiste'}>
            {!d.comidas.length ? <p>Todavía no hay ninguna.</p> : (
              <Grupo>{d.comidas.map((c) => (
                <Fila key={c.id} titulo={c.nombre} a={`/comida/editar/${c.id}`} valor={`${formato(sumar(c.items).kcal, 0)} kcal`}
                  detalle={`${c.hora}, ${formato(sumar(c.items).prot, 0)} g de proteína${c.confianza === 'baja' ? '. Estimación poco segura' : ''}`} />
              ))}</Grupo>
            )}
          </Seccion>
        </>
      )}
    </Pantalla>
  );
}

function useGuardarNueva(fecha: string, sufijo: string) {
  const navegar = useNavigate();
  const avisar = useAviso();
  return async (c: Pick<TComida, 'nombre' | 'items' | 'origen' | 'confianza'>, fav: boolean) => {
    const id = nuevoId();
    await guardarComida({ id, fecha, hora: horaActual(), ...c }, fav);
    avisar({ texto: `${c.nombre} guardada`, deshacer: () => db.comidas.delete(id) });
    navegar(`/comida${sufijo}`);
  };
}

export function ComidaNueva() {
  const { fecha, sufijo } = useFecha();
  const guardar = useGuardarNueva(fecha, sufijo);
  return (
    <Pantalla titulo="Nueva comida" volver={`/comida${sufijo}`}>
      <EditorComida nombre="" items={[]} textoGuardar="Guardar comida" ofrecerGuardada onGuardar={(c, fav) => guardar({ ...c, origen: 'manual' }, fav)} />
    </Pantalla>
  );
}

export function ComidaPegar() {
  const { hoy, fecha, sufijo } = useFecha();
  const guardar = useGuardarNueva(fecha, sufijo);
  const compartido = (useLocation().state as { texto?: string } | null)?.texto ?? '';
  const [texto, setTexto] = useState(compartido);
  const [r, setR] = useState(() => (compartido ? leerComida(compartido) : undefined));
  const [version, setVersion] = useState(0);
  const [datos, setDatos] = useState('');
  const leer = (t: string) => { setR(leerComida(t)); setVersion((v) => v + 1); };
  const c: ComidaIA | undefined = r?.ok ? r.datos : undefined;
  return (
    <Pantalla titulo={c ? 'Revisa la comida' : 'Comida con foto'} volver={`/comida${sufijo}`}>
      {c ? (
        <>
          <p className="pt-4 text-gris">Se guardará en {fecha === hoy ? 'hoy' : fechaLarga(fecha).toLowerCase()}.{c.confianza && ` Confianza de la estimación: ${c.confianza}.`}</p>
          <EditorComida key={version} nombre={c.nombre} items={c.items} textoGuardar="Guardar comida" ofrecerGuardada
            onGuardar={(x, fav) => guardar({ ...x, origen: 'ia', ...(c.confianza ? { confianza: c.confianza } : {}) }, fav)} />
          <button type="button" className="enlace" onClick={() => setR(undefined)}>Volver al texto pegado</button>
        </>
      ) : (
        <ol className="pt-6">
          <PasoGuia n={1} titulo="Copia las instrucciones">
            <Etiqueta texto="¿Sabes algún dato? (opcional)"><input className="campo" placeholder="200 g de arroz, 1 cucharada de aceite" value={datos} onChange={(e) => setDatos(e.target.value)} /></Etiqueta>
            <Copiar texto={promptComida(datos)} clase="boton-sec w-full bg-white">Copiar instrucciones</Copiar>
          </PasoGuia>
          <PasoGuia n={2} titulo="Pégalas en Claude con tu foto"><p className="text-gris">Cuando responda, copia su respuesta completa.</p></PasoGuia>
          <PasoGuia n={3} titulo="Vuelve y pega la respuesta"><PegarRespuesta texto={texto} setTexto={setTexto} error={r && !r.ok ? r.error : undefined} onLeer={leer} /></PasoGuia>
        </ol>
      )}
    </Pantalla>
  );
}

export function ComidaEditar() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const avisar = useAviso();
  const hoy = useHoy();
  const c = useLiveQuery(async () => (await db.comidas.get(id)) ?? null, [id]);
  if (!c) return <Pantalla titulo="Comida" volver="/comida">{c === null && <p className="py-5">Esta comida ya no existe.</p>}</Pantalla>;
  const volver = c.fecha === hoy ? '/comida' : `/comida?fecha=${c.fecha}`;
  return (
    <Pantalla titulo="Editar comida" volver={volver}>
      <EditorComida nombre={c.nombre} items={c.items} textoGuardar="Guardar cambios" ofrecerGuardada
        onGuardar={async (x, fav) => { await guardarComida({ ...c, ...x }, fav); navegar(volver); }} />
      <button type="button" className="enlace text-rojo" onClick={() => void db.comidas.delete(c.id).then(() => {
        avisar({ texto: `${c.nombre} borrada`, deshacer: () => db.comidas.put(c) });
        navegar(volver);
      })}>Borrar comida</button>
    </Pantalla>
  );
}

export function GuardadaEditar() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const g = useLiveQuery(async (): Promise<ComidaGuardada | null> => (await db.comidasGuardadas.get(id)) ?? null, [id]);
  if (!g) return <Pantalla titulo="Mis comidas" volver="/comida">{g === null && <p className="py-5">Esta comida ya no existe.</p>}</Pantalla>;
  return (
    <Pantalla titulo="Editar en Mis comidas" volver="/comida">
      <EditorComida nombre={g.nombre} items={g.items} textoGuardar="Guardar cambios" ofrecerGuardada={false}
        onGuardar={async (x) => { await db.comidasGuardadas.update(g.id, x); navegar('/comida'); }} />
      <Confirmar texto="Quitar de Mis comidas" pregunta="Los días en que ya la registraste no cambian." accion="Quitar"
        onConfirmar={() => db.comidasGuardadas.delete(g.id).then(() => navegar('/comida'))} />
    </Pantalla>
  );
}

export function Metas() {
  const hoy = useHoy();
  const d = useLiveQuery(async () => {
    const mediciones = (await db.mediciones.orderBy('fecha').toArray()).filter((m) => m.pesoKg !== undefined);
    const metas = await db.metas.toArray();
    const config = await leerConfig();
    const meta = metaEn(metas, hoy);
    return { metas, meta, config, peso: pesoSuavizado(mediciones, hoy) ?? mediciones.at(-1)?.pesoKg, ajuste: ajusteSugerido(mediciones, hoy, config, meta?.desde) };
  }, [hoy]);
  return <Pantalla titulo="Metas" volver="/comida">{d && <FormMetas key={d.meta?.id} {...d} />}</Pantalla>;
}

function FormMetas({ metas, meta, config, peso, ajuste }: {
  metas: { id: string; desde: string; kcal: number; protG: number }[]; meta: { kcal: number; protG: number } | undefined;
  config: { protMinPorKg: number; protMaxPorKg: number }; peso: number | undefined; ajuste: number | undefined;
}) {
  const navegar = useNavigate();
  const [kcal, setKcal] = useState(meta?.kcal);
  const [prot, setProt] = useState(meta?.protG);
  return (
    <>
      <form className="space-y-4 py-4" onSubmit={(e) => { e.preventDefault(); if (kcal && prot) void guardarMeta(kcal, prot).then(() => navegar('/comida')); }}>
        <CampoNumero etiqueta="Calorías al día (kcal)" valor={kcal} onChange={setKcal} />
        {ajuste !== undefined && meta && (
          <div className="border-l-4 border-amarillo pl-3">
            <p>Tu peso lleva dos semanas {ajuste > 0 ? 'subiendo menos' : 'subiendo más'} que el rango elegido. Podrías probar con {formato(meta.kcal + ajuste, 0)} kcal ({conSigno(ajuste, 0)}).</p>
            <button type="button" className="enlace" onClick={() => setKcal(meta.kcal + ajuste)}>Usar {formato(meta.kcal + ajuste, 0)} kcal</button>
          </div>
        )}
        <CampoNumero etiqueta="Proteína al día (g)" valor={prot} onChange={setProt} ayuda={peso
          ? `Para tus ${formato(peso)} kg: entre ${formato(peso * config.protMinPorKg, 0)} y ${formato(peso * config.protMaxPorKg, 0)} g.`
          : `Referencia: entre ${formato(config.protMinPorKg)} y ${formato(config.protMaxPorKg)} g por kg de peso. Registra tu peso para calcularlo.`} />
        <button className="boton w-full" disabled={!kcal || !prot}>Guardar metas</button>
      </form>
      {metas.length > 0 && (
        <Seccion titulo="Metas anteriores">
          <ul>{[...metas].sort((a, b) => b.desde.localeCompare(a.desde)).map((m) => <li key={m.id} className="py-1">Desde el {fechaLarga(m.desde).toLowerCase()}: {formato(m.kcal, 0)} kcal, {formato(m.protG, 0)} g</li>)}</ul>
        </Seccion>
      )}
    </>
  );
}
