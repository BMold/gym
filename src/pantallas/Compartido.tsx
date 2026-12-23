import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Pantalla } from '../componentes/Pantalla';
import { extraerJson } from '../ia/extractor';

/** Recibe el texto que public/compartir.js dejó en la caché al usar "Compartir" de Android. */
export function Compartido() {
  const navegar = useNavigate();
  const [vacio, setVacio] = useState(false);
  useEffect(() => {
    void (async () => {
      const cache = await caches.open('compartido');
      const texto = await (await cache.match('texto'))?.text();
      if (!texto) return setVacio(true);
      const j = extraerJson(texto);
      // Si no se reconoce, va a comida: allí se explica el error y se conserva el texto.
      navegar(j.ok && j.datos.tipo === 'entrenamiento' ? '/entrenar/dictar' : '/comida/pegar', { replace: true, state: { texto } });
      await cache.delete('texto');
    })();
  }, [navegar]);
  return <Pantalla titulo="Texto compartido" volver="/">{vacio && <p className="py-5">No llegó ningún texto. Compártelo de nuevo desde Claude.</p>}</Pantalla>;
}
