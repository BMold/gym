export const redondear = (n: number, decimales = 0) => {
  const f = 10 ** decimales;
  return Math.round((n + Number.EPSILON) * f) / f;
};

/** 62.5 → "62,5" */
export const formato = (n: number, decimales = 1) =>
  String(redondear(n, decimales)).replace('.', ',');

export const conSigno = (n: number, decimales = 1) => {
  const t = formato(n, decimales);
  return n > 0 && t !== '0' ? `+${t}` : t;
};

/** Acepta coma o punto decimal. Devuelve undefined si no es un número completo. */
export function leerNumero(texto: string): number | undefined {
  const t = texto.trim().replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : undefined;
}

export const media = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length;
