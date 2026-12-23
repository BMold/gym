import { useState } from 'react';
import { nuevoId } from '../datos/acciones';
import { formato } from '../dominio/numeros';
import { kcalDeMacros, kcalNoCuadra, reescalar, sumar } from '../dominio/nutricion';
import type { Item } from '../dominio/tipos';
import { CampoNumero, Etiqueta } from './Formulario';

type Numeros = { [K in Exclude<keyof Item, 'nombre'>]: number | undefined };
interface Fila extends Numeros { clave: string; abierta: boolean; nombre: string; /** Valores de referencia para reescalar */ base: Item }
const MACROS = [['kcal', 'kcal'], ['prot', 'Prot. (g)'], ['carb', 'Carb. (g)'], ['grasa', 'Grasa (g)']] as const;

const completo = (f: Fila): Item | undefined => {
  const { nombre, g, kcal, prot, carb, grasa } = f;
  if (!nombre.trim() || g === undefined || kcal === undefined || prot === undefined || carb === undefined || grasa === undefined) return undefined;
  return { nombre: nombre.trim(), g, kcal, prot, carb, grasa };
};
const aFila = (i: Item): Fila => ({ ...i, clave: nuevoId(), abierta: false, base: i });
const VACIO: Item = { nombre: '', g: 100, kcal: 0, prot: 0, carb: 0, grasa: 0 };
const filaVacia = (): Fila => ({ ...aFila(VACIO), abierta: true, kcal: undefined, prot: undefined, carb: undefined, grasa: undefined });

export function EditorComida({ nombre: nombreIni, items, textoGuardar, ofrecerGuardada, onGuardar }: {
  nombre: string; items: Item[]; textoGuardar: string; ofrecerGuardada: boolean;
  onGuardar: (c: { nombre: string; items: Item[] }, enMisComidas: boolean) => Promise<unknown>;
}) {
  const [nombre, setNombre] = useState(nombreIni);
  const [filas, setFilas] = useState<Fila[]>(() => (items.length ? items.map(aFila) : [filaVacia()]));
  const [favorita, setFavorita] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const listos = filas.map(completo);
  const validos = listos.filter((i) => i !== undefined);
  const total = sumar(validos);
  const falta = !nombre.trim() ? 'Escribe el nombre de la comida' : !filas.length ? 'Añade un alimento' : validos.length < filas.length ? 'Completa los campos vacíos' : undefined;

  const cambiar = (clave: string, f: (x: Fila) => Fila) => setFilas((fs) => fs.map((x) => (x.clave === clave ? f(x) : x)));
  const cambiarGramos = (clave: string, g: number | undefined) => cambiar(clave, (x) => {
    if (g === undefined || g === 0 || x.base.g <= 0) return { ...x, g };
    // Solo se reescala lo que ya tiene valor.
    const r = reescalar(x.base, g);
    return { ...x, g, ...Object.fromEntries(MACROS.map(([c]) => [c, x[c] === undefined ? undefined : r[c]])) };
  });
  const cambiarMacro = (clave: string, campo: (typeof MACROS)[number][0], v: number | undefined) => cambiar(clave, (x) => {
    const n = { ...x, [campo]: v };
    return { ...n, base: { nombre: '', g: n.g ?? 0, kcal: n.kcal ?? 0, prot: n.prot ?? 0, carb: n.carb ?? 0, grasa: n.grasa ?? 0 } };
  });

  return (
    <form className="space-y-4 py-4" onSubmit={(e) => {
      e.preventDefault();
      if (falta || guardando) return;
      setGuardando(true);
      void onGuardar({ nombre: nombre.trim(), items: validos }, favorita).finally(() => setGuardando(false));
    }}>
      <Etiqueta texto="Nombre de la comida"><input className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} /></Etiqueta>
      <p className="text-gris">Al cambiar los gramos, las calorías y los macros se ajustan en proporción.</p>
      <ul className="space-y-2">
        {filas.map((f, i) => (
          <li key={f.clave} className="space-y-2 rounded-xl bg-white p-4 pb-2">
            <div className="grid grid-cols-[1fr_6rem] gap-2">
              <Etiqueta texto={`Alimento ${i + 1}`}><input className="campo" value={f.nombre} onChange={(e) => cambiar(f.clave, (x) => ({ ...x, nombre: e.target.value }))} /></Etiqueta>
              <CampoNumero etiqueta="Gramos" valor={f.g} onChange={(g) => cambiarGramos(f.clave, g)} />
            </div>
            {f.abierta ? <div className="grid grid-cols-4 gap-2">
              {MACROS.map(([c, etiqueta]) => <CampoNumero key={c} etiqueta={etiqueta} valor={f[c]} onChange={(v) => cambiarMacro(f.clave, c, v)} />)}
            </div> : <p><span className="font-bold">{formato(f.kcal ?? 0, 0)} kcal</span> <span className="text-gris">con {formato(f.prot ?? 0)} g de proteína, {formato(f.carb ?? 0)} g de carbohidratos y {formato(f.grasa ?? 0)} g de grasa</span></p>}
            {listos[i] && kcalNoCuadra(listos[i]) && (
              <p className="border-l-4 border-amarillo pl-3">Revisa este alimento: sus macros dan unas {formato(kcalDeMacros(listos[i]), 0)} kcal, no {formato(listos[i].kcal, 0)}.</p>
            )}
            <div className="flex justify-between gap-3">
              {f.abierta ? <span /> : <button type="button" className="min-h-12 font-bold text-azul" onClick={() => cambiar(f.clave, (x) => ({ ...x, abierta: true }))}>Corregir valores</button>}
              <button type="button" className="min-h-12 font-bold text-rojo" onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))}>Quitar</button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="boton-sec w-full" onClick={() => setFilas((fs) => [...fs, filaVacia()])}>Añadir alimento</button>
      <p><span className="text-xl font-bold">{formato(total.kcal, 0)} kcal</span>, {formato(total.prot, 0)} g proteína, {formato(total.carb, 0)} g carbohidratos, {formato(total.grasa, 0)} g grasa</p>
      {ofrecerGuardada && (
        <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="size-6 accent-azul" checked={favorita} onChange={(e) => setFavorita(e.target.checked)} />Añadir a Mis comidas</label>
      )}
      <button className="boton min-h-14 w-full" disabled={!!falta || guardando}>{falta ?? textoGuardar}</button>
    </form>
  );
}
