export type EstadoAlmacenamiento = 'protegido' | 'sin_proteger' | 'no_disponible';

/** Pide a Chrome que no borre los datos cuando al celular le falte espacio. */
export async function protegerDatos(): Promise<EstadoAlmacenamiento> {
  if (!navigator.storage?.persist) return 'no_disponible';
  try {
    const ok = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    return ok ? 'protegido' : 'sin_proteger';
  } catch {
    return 'no_disponible';
  }
}
