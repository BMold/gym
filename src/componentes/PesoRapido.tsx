import { useState } from 'react';
import { nuevoId } from '../datos/acciones';
import { db } from '../datos/db';
import type { FechaLocal } from '../dominio/fechas';
import type { Medicion } from '../dominio/tipos';
import { Paso } from './Formulario';

/** Una medición por día: guardar otra vez el mismo día completa o corrige la existente. */
export async function guardarMedicion(fecha: FechaLocal, cambios: Partial<Omit<Medicion, 'id' | 'fecha'>>) {
  await db.transaction('rw', db.mediciones, async () => {
    const previa = await db.mediciones.where('fecha').equals(fecha).first();
    await db.mediciones.put({ ...(previa ?? { id: nuevoId(), fecha }), ...cambios });
  });
}

export function PesoRapido({ fecha, sugerido, onListo }: { fecha: FechaLocal; sugerido: number | undefined; onListo?: () => void }) {
  const [kg, setKg] = useState(sugerido);
  return (
    <form className="mt-2 space-y-2 text-tinta" onSubmit={(e) => { e.preventDefault(); if (kg) void guardarMedicion(fecha, { pesoKg: kg }).then(onListo); }}>
      <Paso etiqueta="Peso (kg)" valor={kg} onChange={setKg} paso={0.1} />
      <button className="boton w-full" disabled={!kg}>Guardar peso</button>
    </form>
  );
}
