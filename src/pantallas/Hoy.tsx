import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Avance } from '../componentes/Avance';
import { Pantalla, Seccion } from '../componentes/Pantalla';
import { PesoRapido } from '../componentes/PesoRapido';
import { Semana } from '../componentes/Semana';
import { useHoy } from '../componentes/useHoy';
import { diaQueToca, iniciarSesion, sesionAbierta } from '../datos/acciones';
import { db } from '../datos/db';
import { aDate, fechaLarga } from '../dominio/fechas';
import { formato } from '../dominio/numeros';
import { metaEn, totalDe } from '../dominio/nutricion';

export function Hoy() {
  const hoy = useHoy();
  const navegar = useNavigate();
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
    nombres: new Map((await db.ejercicios.toArray()).map((e) => [e.id, e.nombre])),
  }), [hoy]);
  const t = totalDe(d?.comidas ?? []);
  const pesoHoy = d?.pesos.find((m) => m.fecha === hoy)?.pesoKg;
  const diasRespaldo = d?.respaldo ? Math.round((aDate(hoy).getTime() - aDate(d.respaldo).getTime()) / 86_400_000) : undefined;

  return (
    <Pantalla titulo={fechaLarga(hoy)} cabecera={<Semana hoy={hoy} />}>
      {d && (
        <>
          <Seccion titulo={d.abierta ? `${d.abierta.nombreDia} en curso` : d.hecha ? `${d.hecha.nombreDia} completado` : d.toca ? `Toca ${d.toca.nombre}` : 'Entrenamiento'}>
            {d.abierta ? <Link className="boton mt-2 w-full" to={`/entrenar/sesion/${d.abierta.id}`}>Continuar entrenamiento</Link>
              : d.hecha ? <Link className="enlace" to={`/entrenar/sesion/${d.hecha.id}`}>Ver el entrenamiento de hoy</Link>
                : d.toca ? (
                  <>
                    <p>{d.toca.ejercicios.map((e) => d.nombres.get(e.ejercicioId)).join(', ')}</p>
                    <button type="button" className="boton mt-3 w-full" onClick={() => void iniciarSesion(d.toca).then((id) => navegar(`/entrenar/sesion/${id}`))}>Empezar {d.toca.nombre}</button>
                  </>
                ) : <Link className="enlace" to="/entrenar/rutina">Crear tu rutina</Link>}
          </Seccion>
          <Seccion titulo="Comida">
            {!d.comidas.length && <p>Sin datos todavía.</p>}
            {(d.comidas.length > 0 || d.meta) && (
              <>
                <Avance nombre="Calorías" valor={t.kcal} meta={d.meta?.kcal} unidad="kcal" />
                <Avance nombre="Proteína" valor={t.prot} meta={d.meta?.protG} unidad="g" />
              </>
            )}
            <div className="flex gap-x-6"><Link className="enlace" to="/comida">Registrar comida</Link>
              {!d.meta && <Link className="enlace" to="/comida/metas">Definir metas</Link>}</div>
          </Seccion>
          <Seccion titulo="Peso de hoy">
            {pesoHoy !== undefined && !editarPeso
              ? <p className="flex items-center justify-between"><span className="text-2xl font-bold text-tinta">{formato(pesoHoy)} kg</span><button type="button" className="enlace" onClick={() => setEditarPeso(true)}>Corregir</button></p>
              : <PesoRapido key={hoy} fecha={hoy} sugerido={pesoHoy ?? d.pesos.at(-1)?.pesoKg} onListo={() => setEditarPeso(false)} />}
          </Seccion>
          {d.hayDatos && (
            <Seccion titulo="Copia de seguridad">
              <p className={diasRespaldo === undefined || diasRespaldo > 7 ? 'font-bold text-tinta' : ''}>
                {diasRespaldo === undefined ? 'Todavía no has hecho ninguna.' : diasRespaldo <= 0 ? 'La última es de hoy.' : diasRespaldo === 1 ? 'La última es de ayer.' : `La última es de hace ${diasRespaldo} días.`}
              </p>
              <Link className="enlace" to="/ajustes">Hacer una copia</Link>
            </Seccion>
          )}
        </>
      )}
    </Pantalla>
  );
}
