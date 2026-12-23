import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../datos/db';
import type { Ejercicio } from '../dominio/tipos';

const limpiar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Lista de ejercicios activos con búsqueda. Con `similarA`, primero los del mismo músculo. */
export function SelectorEjercicio({ excluir, similarA, onElegir, onCancelar }: {
  excluir: string[]; similarA?: Ejercicio; onElegir: (id: string) => void; onCancelar: () => void;
}) {
  const [q, setQ] = useState('');
  const todos = useLiveQuery(() => db.ejercicios.toArray()) ?? [];
  const directos = new Set(similarA?.musculos.filter((m) => m.factor === 1).map((m) => m.musculo));
  const parecido = (e: Ejercicio) => (e.musculos.some((m) => m.factor === 1 && directos.has(m.musculo)) ? 0 : 1);
  const lista = todos.filter((e) => !e.archivado && !excluir.includes(e.id) && limpiar(e.nombre).includes(limpiar(q)))
    .sort((a, b) => parecido(a) - parecido(b) || a.nombre.localeCompare(b.nombre, 'es'));
  return (
    <div className="mt-2 rounded-lg border border-linea bg-fondo p-3">
      <input type="search" className="campo" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-2 max-h-72 divide-y divide-linea overflow-y-auto">
        {lista.map((e) => <li key={e.id}><button type="button" className="min-h-12 w-full text-left font-medium" onClick={() => onElegir(e.id)}>{e.nombre}</button></li>)}
        {!lista.length && <li className="py-3 text-gris">Ningún ejercicio coincide.</li>}
      </ul>
      <button type="button" className="enlace" onClick={onCancelar}>Cancelar</button>
    </div>
  );
}
