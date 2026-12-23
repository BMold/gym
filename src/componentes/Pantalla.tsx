import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { Icono, type NombreIcono } from './Icono';

export function Pantalla({ titulo, cabecera, volver, children }: { titulo: string; cabecera?: ReactNode; volver?: string; children: ReactNode }) {
  return (
    <>
      <header className="bg-azul px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-1">
            {volver && <Link to={volver} aria-label="Volver" className="-ml-3 grid size-12 shrink-0 place-items-center rounded-full"><Icono nombre="volver" /></Link>}
            <h1 className="min-w-0 pt-1.5 text-3xl leading-tight text-balance break-words">{titulo}</h1>
          </div>
          <NavLink to="/ajustes" aria-label="Ajustes" className="-mr-2 grid size-12 shrink-0 place-items-center rounded-full aria-[current=page]:bg-white aria-[current=page]:text-azul">
            <Icono nombre="ajustes" />
          </NavLink>
        </div>
        {cabecera}
      </header>
      <main className="px-5">{children}</main>
    </>
  );
}

/** Bloque de la pantalla. El texto va sobre el fondo; lo que se puede tocar va en blanco. */
export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="pt-6">
      <h2 className="text-lg">{titulo}</h2>
      <div className="mt-2 text-gris">{children}</div>
    </section>
  );
}

/** Filas blancas unidas. */
export function Grupo({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-linea overflow-hidden rounded-xl bg-white">{children}</ul>;
}

/** Fila que se toca entera. Con flecha si abre otra pantalla; si hace algo al momento, `accion` dice qué. */
export function Fila({ titulo, detalle, valor, icono, a, alTocar, accion, etiqueta }: {
  titulo: string; detalle?: ReactNode; valor?: ReactNode; icono?: NombreIcono; a?: string; alTocar?: () => void; accion?: string; etiqueta?: string;
}) {
  const clase = 'flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left text-gris active:bg-linea/50';
  const dentro = (
    <>
      {icono && <span className="text-azul"><Icono nombre={icono} /></span>}
      <span className="min-w-0 flex-1"><span className="block font-bold text-tinta">{titulo}</span>{detalle}</span>
      {valor !== undefined && <span className="shrink-0 font-bold text-tinta tabular-nums">{valor}</span>}
      {accion ? <span className="shrink-0 font-bold text-azul">{accion}</span> : <Icono nombre="sig" clase="size-5" />}
    </>
  );
  return <li>{a ? <Link to={a} aria-label={etiqueta} className={clase}>{dentro}</Link> : <button type="button" aria-label={etiqueta} onClick={alTocar} className={clase}>{dentro}</button>}</li>;
}

/** Contenido secundario, cerrado hasta que se pide. */
export function Plegable({ titulo, abierto, children }: { titulo: string; abierto?: boolean; children: ReactNode }) {
  return (
    <details open={abierto} className="group rounded-xl bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-bold text-tinta">
        {titulo}<span className="transition-transform group-open:rotate-90 motion-reduce:transition-none"><Icono nombre="sig" clase="size-5" /></span>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
