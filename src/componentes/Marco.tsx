import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { AvisoVersion } from './AvisoVersion';
import { BarraDescanso } from './BarraDescanso';
import { Icono, type NombreIcono } from './Icono';

const secciones: { ruta: string; nombre: string; icono: NombreIcono }[] = [
  { ruta: '/', nombre: 'Hoy', icono: 'hoy' },
  { ruta: '/entrenar', nombre: 'Entrenar', icono: 'entrenar' },
  { ruta: '/comida', nombre: 'Comida', icono: 'comida' },
  { ruta: '/progreso', nombre: 'Progreso', icono: 'progreso' },
];

export function Marco() {
  const { pathname } = useLocation();
  // Al entrenar se oculta la barra: deja sitio para el descanso y el botón de guardar.
  const entrenando = pathname.startsWith('/entrenar/sesion/');
  // Con llaves: en Chrome reciente scrollTo devuelve una promesa y React la tomaría como limpieza.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[calc(10rem+env(safe-area-inset-bottom))]">
      <Outlet />
      <div className="fixed inset-x-0 bottom-0 z-10">
        <AvisoVersion />
        <BarraDescanso />
        {entrenando ? <div className="h-[env(safe-area-inset-bottom)] bg-white" /> : <nav aria-label="Secciones" className="border-t border-linea bg-white pb-[env(safe-area-inset-bottom)]">
          <ul className="mx-auto grid max-w-xl grid-cols-4">
            {secciones.map((s) => (
              <li key={s.ruta}>
                <NavLink to={s.ruta} end={s.ruta === '/'} className="group flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium text-gris aria-[current=page]:font-bold aria-[current=page]:text-tinta">
                  <span className="rounded-full px-5 py-1 group-aria-[current=page]:bg-amarillo">
                    <Icono nombre={s.icono} />
                  </span>
                  {s.nombre}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>}
      </div>
    </div>
  );
}
