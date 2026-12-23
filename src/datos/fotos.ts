import type { Foto } from '../dominio/tipos';
import { nuevoId } from './acciones';
import { db } from './db';

const LADO_MAX = 1600;

/** Reduce la foto a 1600 px en su lado mayor y la guarda como JPEG. */
export async function guardarFoto(archivo: File, fecha: string, pose: Foto['pose']) {
  const original = await createImageBitmap(archivo).catch(() => { throw new Error('No se pudo leer la imagen. Prueba con una foto JPG o PNG.'); });
  const f = Math.min(1, LADO_MAX / Math.max(original.width, original.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(original.width * f);
  lienzo.height = Math.round(original.height * f);
  lienzo.getContext('2d')!.drawImage(original, 0, 0, lienzo.width, lienzo.height);
  original.close();
  const imagen = await new Promise<Blob>((ok, no) => lienzo.toBlob((b) => (b ? ok(b) : no(new Error('No se pudo comprimir la imagen.'))), 'image/jpeg', 0.85));
  const foto: Foto = { id: nuevoId(), fecha, pose, imagen };
  await db.fotos.add(foto);
  return foto;
}
