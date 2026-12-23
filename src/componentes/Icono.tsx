const trazos = {
  hoy: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  entrenar: 'M2 12h2M20 12h2M8 12h8M4 9v6M20 9v6M7 6v12M17 6v12',
  comida: 'M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6v11z',
  progreso: 'M4 4v16h16M8 15l4-5 3 3 5-7',
  sig: 'M9 5l7 7-7 7',
  arriba: 'M12 19V5M6 11l6-6 6 6',
  mas: 'M12 5v14M5 12h14',
  hecho: 'M5 12.5l4.5 4.5L19 7.5',
  camara: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
  lapiz: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  volver: 'M15 5l-7 7 7 7',
  ajustes: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
};
export type NombreIcono = keyof typeof trazos;

export function Icono({ nombre, clase = 'size-6' }: { nombre: NombreIcono; clase?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`shrink-0 ${clase}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={trazos[nombre]} />
    </svg>
  );
}
