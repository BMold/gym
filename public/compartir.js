// Cargado por el service worker. Atiende el POST de "Compartir" de Android, también sin internet.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'POST' || !new URL(event.request.url).pathname.endsWith('/compartir')) return;
  event.respondWith((async () => {
    const datos = await event.request.formData();
    const texto = datos.get('text') || datos.get('title') || '';
    const cache = await caches.open('compartido');
    await cache.put('texto', new Response(String(texto)));
    return Response.redirect(new URL('./#/compartido', self.registration.scope).href, 303);
  })());
});
