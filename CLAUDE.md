# Bilbo: guía para quien toque el código

React con Vite, sin servidor propio. Todo lo que ve el usuario va en español.

- `src/progresion.js`, `src/rutina.js`, `src/fusion.js`: las reglas. Funciones puras, con pruebas en `pruebas/`. Si cambias una regla, cambia o añade su prueba.
- `src/logica.js`: estado de la app y lo que piden las pantallas.
- `src/store.js`: guardado. Primero en el móvil (localStorage) y después, si hay, en Supabase. Lo que no se sube queda pendiente y se reintenta.
- `src/sw.js`: la app abre sin conexión. `vite.config.js` le pone la lista de archivos al compilar.
- `supabase/bilbo.sql`: tablas y seguridad por filas. Se puede ejecutar varias veces.

Antes de dar algo por hecho: `npm test`, `npm run build` y pruébalo a 360 px de ancho.

Nunca subas `.env`, copias de entrenos (`bilbo-*.json`) ni claves secretas.
