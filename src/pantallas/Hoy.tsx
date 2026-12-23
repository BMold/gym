import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { Avance } from '../componentes/Avance';
import { Icono } from '../componentes/Icono';
import { Fila, Grupo, Pantalla, Seccion } from '../componentes/Pantalla';
import { PesoRapido } from '../componentes/PesoRapido';
import { Semana } from '../componentes/Semana';
import { TarjetaDia } from '../componentes/TarjetaDia';
import { useHoy } from '../componentes/useHoy';
import { diaQueToca, sesionAbierta } from '../datos/acciones';
import { db } from '../datos/db';
import { aDate, fechaLarga } from '../dominio/fechas';
import { formato } from '../dominio/numeros';
import { metaEn, totalDe } from '../dominio/nutricion';

export function Hoy() {
  const hoy = useHoy();
  const [editarPeso, setEditarPeso] = useState(false);
  const d = useLiveQuery(async () => ({
    abierta: await sesionAbierta(),
    hecha: (await db.sesiones.where('fecha').equals(hoy).toArray()).find((s) => s.fin !== undefined),
    toca: await diaQueToca(),
    comidas: await db.comidas.where('fecha').equals(hoy).toArray(),
    meta: metaEn(await db.metas.toArray(), hoy),
    pesos: (await db.mediciones.orderBy('fecha').toArray()).filter((m) => m.pesoKg !== undefined),
    respaldo: (await db.ajustes.get('ultimoRespaldo'))?.valor as string | undefined,
    hayDatos: (await db.sesiones.count()) + (await db.comidas.count()) + (await db.mediciones.count()) > 0,
    guia: ((await db.ajustes.get('guia'))?.valor ?? {}) as { rutina?: boolean; oculta?: boolean },
  }), [hoy]);
  const t = totalDe(d?.comidas ?? []);
  const pesoHoy = d?.pesos.find((m) => m.fecha === hoy)?.pesoKg;
  const diasRespaldo = d?.respaldo ? Math.round((aDate(hoy).getTime() - aDate(d.respaldo).getTime()) / 86_400_000) : undefined;

  const pasos = d ? [
    { titulo: 'Revisa tu rutina', a: '/entrenar/rutina', hecho: !!d.guia.rutina },
    { titulo: 'Define calorías y proteína', a: '/comida/metas', hecho: !!d.meta },
    { titulo: 'Registra tu peso', a: '/progreso?ver=peso', hecho: d.pesos.length > 0 },
  ] : [];

  return (
    <Pantalla titulo={fechaLarga(hoy)} cabecera={<Semana hoy={hoy} />}>
      {d && (
        <>
          {!d.guia.oculta && pasos.some((x) => !x.hecho) && (
            <Seccion titulo="Prepara la app">
              <Grupo>
                {pasos.map((x) => (
                  <li key={x.a}><Link to={x.a} className="flex min-h-14 items-center gap-3 px-4 text-tinta">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full ${x.hecho ? 'bg-azul text-white' : 'border-2 border-gris/50'}`}>{x.hecho && <Icono nombre="hecho" clase="size-4" />}</span>
                    <span className={`flex-1 ${x.hecho ? 'text-gris' : 'font-bold'}`}>{x.titulo}{x.hecho && <span className="sr-only"> (listo)</span>}</span>
                    {!x.hecho && <Icono nombre="sig" clase="size-5" />}
                  </Link></li>
                ))}
              </Grupo>
              <button type="button" className="enlace" onClick={() => void db.ajustes.put({ clave: 'guia', valor: { ...d.guia, oculta: true } })}>Ocultar esta lista</button>
            </Seccion>
          )}

          {d.abierta ? (
            <section className="mt-5 rounded-xl bg-white p-4">
              <p className="text-gris">En curso</p>
              <h2 className="text-3xl font-extrabold [font-stretch:118%]">{d.abierta.nombreDia}</h2>
              <Link className="boton mt-4 min-h-14 w-full text-lg" to={`/entrenar/sesion/${d.abierta.id}`}>Continuar entrenamiento</Link>
            </section>
          ) : d.hecha ? (
            <Seccion titulo="Entrenamiento"><Grupo><Fila icono="hecho" titulo={`${d.hecha.nombreDia} completado`} detalle="Ver lo que hiciste hoy" a={`/entrenar/sesion/${d.hecha.id}`} /></Grupo></Seccion>
          ) : d.toca ? <TarjetaDia dia={d.toca} />
            : <Seccion titulo="Entrenamiento"><Grupo><Fila icono="mas" titulo="Crear tu rutina" a="/entrenar/rutina" /></Grupo></Seccion>}

          <Seccion titulo="Comida">
            <Link to="/comida" aria-label="Ver y registrar comida" className="block rounded-xl bg-white px-4 pt-1 pb-4">
              {d.comidas.length > 0 || d.meta ? (
                <>
                  <Avance nombre="Calorías" valor={t.kcal} meta={d.meta?.kcal} unidad="kcal" />
                  <Avance nombre="Proteína" valor={t.prot} meta={d.meta?.protG} unidad="g" />
                </>
              ) : <p className="pt-3 text-tinta">Todavía no registraste comida hoy.</p>}
              <span className="mt-3 flex items-center justify-between font-bold text-azul">Añadir comida<Icono nombre="sig" clase="size-5" /></span>
            </Link>
          </Seccion>

          <Seccion titulo="Tu cuerpo y tus datos">
            <Grupo>
              {editarPeso
                ? <li className="px-4 py-3"><PesoRapido fecha={hoy} sugerido={pesoHoy ?? d.pesos.at(-1)?.pesoKg} onListo={() => setEditarPeso(false)} /></li>
                : <Fila titulo="Peso de hoy" {...(pesoHoy === undefined ? { detalle: 'Sin registrar', accion: 'Registrar' } : { valor: `${formato(pesoHoy)} kg`, accion: 'Corregir' })} alTocar={() => setEditarPeso(true)} />}
              {d.hayDatos && (
                <Fila titulo="Copia de seguridad" a="/ajustes" detalle={
                  <span className={diasRespaldo === undefined || diasRespaldo > 7 ? 'font-bold text-rojo' : ''}>
                    {diasRespaldo === undefined ? 'Todavía no has hecho ninguna' : diasRespaldo <= 0 ? 'La última es de hoy' : diasRespaldo === 1 ? 'La última es de ayer' : `La última es de hace ${diasRespaldo} días`}
                  </span>} />
              )}
            </Grupo>
          </Seccion>
        </>
      )}
    </Pantalla>
  );
}
