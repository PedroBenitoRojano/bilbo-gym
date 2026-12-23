# Bilbo

App del gimnasio para entrenar con el método Bilbo. Te dice qué peso toca hoy en cada ejercicio, apuntas las repeticiones y ves cómo progresas.

![Hoy, apuntar, historial y progreso](docs/pantallas.png)

- **Aprende cuánto subes en cada ejercicio.** Si en banca subes de 1,25 en 1,25 y en la máquina de 7 en 7, te propone eso. También puedes ponerlo a mano.
- **Te pone el entreno de siempre**, con el peso y las repeticiones para superar la última vez.
- **Se instala en iPhone y Android** desde el navegador y funciona sin conexión.
- **Los datos son tuyos.** Se guardan en tu móvil y, si quieres, en tu propio Supabase.

## Instalarla con Claude

Abre Claude Code en una carpeta vacía y pega esto:

```text
Instálame la app Bilbo desde https://github.com/PedroBenitoRojano/bilbo-gym

1. Descarga el repositorio en esta carpeta y lee su README y su CLAUDE.md.
2. Comprueba que tengo Node 20.19 o más nuevo. Si no, dime cómo instalarlo.
3. Ejecuta npm install, npm test y npm run build, y arregla lo que falle.
4. Publícala en mi cuenta de Vercel con la dirección que yo elija. Si no tengo
   cuenta o no he entrado, dime dónde hacerlo y espera. No necesita ninguna
   variable de entorno.
5. Abre la dirección publicada y comprueba que puedo añadir un ejercicio,
   apuntar una serie y que sigue ahí al recargar.
6. Dame la dirección y los pasos para instalarla en mi móvil. Pregúntame si es
   iPhone o Android.
7. Pregúntame si quiero ver mis entrenos en varios aparatos. Solo si digo que
   sí, ayúdame con la parte «Guardar en tu Supabase» del README.

No me pidas contraseñas ni claves secretas por el chat, y avísame antes de
cualquier cosa que cueste dinero.
```

## Instalarla a mano

Hace falta [Node](https://nodejs.org) 20.19 o más nuevo.

```bash
git clone https://github.com/PedroBenitoRojano/bilbo-gym.git
cd bilbo-gym
npm install
npm run dev
```

Para tenerla en el móvil hay que publicarla en una dirección `https`. Es una web normal: `npm run build` la deja en `dist/` y sirve cualquier alojamiento. Con Vercel, desde la carpeta:

```bash
npx vercel deploy --prod
```

### Ponerla en el móvil

- **iPhone:** abre la dirección en Safari, pulsa Compartir y «Añadir a pantalla de inicio».
- **Android:** ábrela en Chrome y pulsa Instalar en Ajustes, o «Añadir a pantalla de inicio» en el menú.

Instálala antes de empezar a apuntar. En iPhone, la app instalada no comparte los datos con Safari. Si ya habías apuntado algo, usa «Guardar copia» y «Traer copia» en Ajustes.

## Guardar en tu Supabase

Es opcional. Sirve para ver tus entrenos en varios aparatos y no perderlos si cambias de móvil.

1. Crea un proyecto en [supabase.com](https://supabase.com). Mira en su web qué incluye el plan gratuito.
2. Abre el SQL Editor, pega entero [`supabase/bilbo.sql`](supabase/bilbo.sql) y pulsa Run.
3. En la app, ve a Ajustes, «Conectar mi Supabase», y pega la Project URL y la clave pública (`sb_publishable_…`). Las dos están en el botón Connect de Supabase. La clave secreta no hace falta, y la app la rechaza.
4. Crea tu cuenta con correo y contraseña. Lo que ya tenías apuntado se sube solo.
5. Cuando tengas tu cuenta, desactiva los registros nuevos en Authentication para que no entre nadie más.

Si Supabase te manda un correo para confirmar la cuenta y el enlace abre una página que no carga, la cuenta ya está confirmada: vuelve a la app y pulsa Entrar.

Cada cuenta ve solo sus datos: lo impone la base de datos, no la app.

<details>
<summary>Que la web salga ya conectada</summary>

Copia `.env.example` como `.env`, rellénalo y vuelve a compilar. En Vercel, pon esas variables en el proyecto. Así la app pide entrar nada más abrirla.
</details>

## Cómo decide el peso

La primera serie de cada ejercicio es la serie Bilbo: un peso ligero a muchas repeticiones.

- **15 repeticiones o más:** la próxima vez propone subir. El salto sale de tus últimas subidas, y las recientes cuentan más. Si hay un peso que ya has usado cerca, propone ese, porque sabe que existe.
- **Menos de 15:** se cierra el ciclo y propone empezar otro con menos peso.
- **Con menos de tres subidas** todavía no sabe cuánto subes. Usa 2 kg en mancuernas, 5 en pierna, espalda y máquinas, y 2,5 en lo demás. Lo indica como «por defecto».

El 1RM es una estimación: peso × (1 + repeticiones / 30).

## Licencia

[MIT](LICENSE). Úsala, cámbiala y compártela.
