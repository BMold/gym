import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface Mensaje { texto: string; deshacer?: (() => Promise<unknown>) | undefined; error?: boolean }
const Contexto = createContext<(m: Mensaje) => void>(() => {});
export const useAviso = () => useContext(Contexto);

export function ProveedorAviso({ children }: { children: ReactNode }) {
  const [m, setM] = useState<Mensaje>();
  const avisar = useCallback((x: Mensaje) => setM(x), []);
  useEffect(() => {
    if (!m) return;
    const t = setTimeout(() => setM(undefined), 4000);
    return () => clearTimeout(t);
  }, [m]);
  // Un guardado que falla (p. ej. sin espacio) nunca debe pasar desapercibido.
  useEffect(() => {
    const fallo = (e: PromiseRejectionEvent) =>
      setM({ texto: `No se pudo completar: ${e.reason instanceof Error ? e.reason.message : String(e.reason)}`, error: true });
    window.addEventListener('unhandledrejection', fallo);
    return () => window.removeEventListener('unhandledrejection', fallo);
  }, []);
  return (
    <Contexto value={avisar}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(8rem+env(safe-area-inset-bottom))] z-20 px-3">
        {m && (
          <div className={`pointer-events-auto mx-auto flex min-h-14 max-w-lg items-center gap-2 rounded-lg pr-2 pl-4 text-white ${m.error ? 'bg-rojo' : 'bg-tinta'}`}>
            <p className="flex-1 py-2">{m.texto}</p>
            {m.deshacer && (
              <button type="button" className="min-h-12 px-3 font-bold text-amarillo" onClick={() => { void m.deshacer!(); setM(undefined); }}>Deshacer</button>
            )}
          </div>
        )}
      </div>
    </Contexto>
  );
}
