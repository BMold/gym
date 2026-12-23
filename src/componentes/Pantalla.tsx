import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { Icono } from './Icono';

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

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="border-b border-linea py-5 last:border-0">
      <h2 className="text-lg">{titulo}</h2>
      <div className="mt-1 text-gris">{children}</div>
    </section>
  );
}
