import { useRegisterSW } from 'virtual:pwa-register/react';

export function AvisoVersion() {
  const { needRefresh: [hayNueva, setHayNueva], updateServiceWorker } = useRegisterSW();
  if (!hayNueva) return null;
  return (
    <div role="status" className="mx-auto mb-2 flex max-w-xl items-center gap-2 bg-tinta py-2 pr-2 pl-5 text-white">
      <p className="flex-1">Hay una versión nueva.</p>
      <button type="button" className="min-h-12 px-3" onClick={() => setHayNueva(false)}>Después</button>
      <button type="button" className="min-h-12 rounded-lg bg-amarillo px-4 font-bold text-tinta" onClick={() => void updateServiceWorker(true)}>Actualizar</button>
    </div>
  );
}
