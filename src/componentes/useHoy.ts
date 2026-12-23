import { useEffect, useState } from 'react';
import { fechaLocal } from '../dominio/fechas';

/** Fecha de hoy; se actualiza al volver a la app, que puede quedar abierta de un día para otro. */
export function useHoy() {
  const [hoy, setHoy] = useState(() => fechaLocal());
  useEffect(() => {
    const revisar = () => setHoy(fechaLocal());
    document.addEventListener('visibilitychange', revisar);
    const cada = setInterval(revisar, 60_000);
    return () => { document.removeEventListener('visibilitychange', revisar); clearInterval(cada); };
  }, []);
  return hoy;
}
