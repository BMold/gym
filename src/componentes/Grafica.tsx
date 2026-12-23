import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { aDate, fechaLocal, type FechaLocal } from '../dominio/fechas';
import { formato } from '../dominio/numeros';

export interface Punto { fecha: FechaLocal; valor?: number | undefined; suave?: number | undefined }

const corta = (t: number) => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Una medida en el tiempo. Con `suave`, los datos van como puntos y la media como línea. */
export default function Grafica({ puntos, nombre, unidad, decimales = 1 }: { puntos: Punto[]; nombre: string; unidad: string; decimales?: number }) {
  const datos = puntos.map((p) => ({ ...p, t: aDate(p.fecha).getTime() }));
  const conMedia = puntos.some((p) => p.suave !== undefined);
  const texto = (n: number) => `${formato(n, decimales)} ${unidad}`.trim();
  const unDia = 86_400_000;
  const primero = datos[0]!.t;
  const ultimo = datos.at(-1)!.t;
  const dominio: [number, number] = primero === ultimo ? [primero - unDia, ultimo + unDia] : [primero, ultimo];
  const marcas = primero === ultimo ? [primero] : [...new Set([0, 1 / 3, 2 / 3, 1].map((f) => aDate(fechaLocal(new Date(primero + (ultimo - primero) * f))).getTime()))];
  return (
    <figure className="my-2 text-tinta">
      <figcaption className="flex flex-wrap items-center gap-x-4 text-sm">
        {conMedia ? (
          <>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-gris" />{nombre}</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-azul" />Media de 7 días</span>
          </>
        ) : `${nombre}${unidad ? ` (${unidad})` : ''}`}
      </figcaption>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={datos} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#c6cfdb" />
            <XAxis dataKey="t" type="number" domain={dominio} ticks={marcas} tickFormatter={corta} tick={{ fill: '#51607a', fontSize: 13 }} tickLine={false} axisLine={{ stroke: '#c6cfdb' }} />
            <YAxis width={44} domain={([a, b]) => { const m = Math.max((b - a) * 0.15, b * 0.005); return [a - m, b + m]; }} tickCount={4}
              tickFormatter={(n: number) => formato(n, decimales)} tick={{ fill: '#51607a', fontSize: 13 }} tickLine={false} axisLine={false} />
            <Tooltip labelFormatter={(t) => corta(Number(t))} formatter={(v) => texto(Number(v))} contentStyle={{ borderRadius: 8, borderColor: '#c6cfdb', color: '#10203f' }} itemStyle={{ color: '#10203f' }} />
            <Line dataKey="valor" name={nombre} stroke={conMedia ? 'none' : '#1b4fa8'} strokeWidth={2} connectNulls isAnimationActive={false}
              dot={conMedia ? { r: 3, fill: '#51607a', stroke: 'none' } : { r: 4, fill: '#1b4fa8', stroke: '#edf0f4', strokeWidth: 2 }} />
            {conMedia && <Line dataKey="suave" name="Media de 7 días" stroke="#1b4fa8" strokeWidth={2.5} dot={false} connectNulls isAnimationActive={false} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary className="flex min-h-12 cursor-pointer items-center font-bold text-azul underline underline-offset-4">Ver valores</summary>
        <table className="w-full text-left tabular-nums">
          <thead><tr><th>Fecha</th><th>{nombre}</th>{conMedia && <th>Media</th>}</tr></thead>
          <tbody>{[...puntos].reverse().map((p, i) => (
            <tr key={i} className="border-t border-linea"><td className="py-1">{p.fecha}</td><td>{p.valor === undefined ? '' : texto(p.valor)}</td>
              {conMedia && <td>{p.suave === undefined ? '' : texto(p.suave)}</td>}</tr>
          ))}</tbody>
        </table>
      </details>
    </figure>
  );
}
