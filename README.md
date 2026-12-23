# Progreso muscular

PWA personal para registrar entrenamientos, comida y medidas. Los datos viven en el celular (IndexedDB).

```
npm run dev      # desarrollo
npm test         # pruebas de cálculos y base de datos
npm run build    # compilar
npm run e2e      # pruebas en navegador (requiere compilar antes; la primera vez: npx playwright install chromium)
```

Cada push a `main` prueba, compila y publica en GitHub Pages (Settings > Pages > Source: GitHub Actions).

**Los datos están ligados a la dirección de la app.** Cambiar de dominio o de nombre de repositorio los deja atrás: exporta antes.

El esquema publicado en `src/datos/db.ts` no se modifica: cada cambio va en una versión nueva de Dexie.

Estado: fases 0 a 4 implementadas. La rutina inicial (`src/datos/rutinaInicial.ts`) es un ejemplo editable desde la app.
