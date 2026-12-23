import { formato } from '../dominio/numeros';

/** Consumido contra la meta del día. */
export function Avance({ nombre, valor, meta, unidad }: { nombre: string; valor: number; meta: number | undefined; unidad: string }) {
  const falta = meta === undefined ? 0 : meta - valor;
  return (
    <div className="mt-3 text-tinta">
      <p className="flex items-baseline justify-between gap-2">
        <span>{nombre}: <span className="text-xl font-bold tabular-nums">{formato(valor, 0)}</span>{meta !== undefined && ` de ${formato(meta, 0)}`} {unidad}</span>
        {meta !== undefined && <span className="text-gris">{falta >= 0.5 ? `Faltan ${formato(falta, 0)}` : 'Meta alcanzada'}</span>}
      </p>
      {meta !== undefined && <div className="mt-1 h-3 overflow-hidden rounded-full bg-linea"><div className="h-full rounded-full bg-azul" style={{ width: `${meta ? Math.min(100, (valor / meta) * 100) : 0}%` }} /></div>}
    </div>
  );
}
