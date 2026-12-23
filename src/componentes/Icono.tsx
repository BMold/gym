const trazos = {
  hoy: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  entrenar: 'M2 12h2M20 12h2M8 12h8M4 9v6M20 9v6M7 6v12M17 6v12',
  comida: 'M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6v11z',
  progreso: 'M4 4v16h16M8 15l4-5 3 3 5-7',
  volver: 'M15 5l-7 7 7 7',
  ajustes: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
};
export type NombreIcono = keyof typeof trazos;

export function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={trazos[nombre]} />
    </svg>
  );
}
