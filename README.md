# Soma · sitio web

Sitio de Soma (psicología, psicoterapia con hipnosis ericksoniana y constelaciones familiares). Vite + React + TypeScript; cada ruta se prerenderiza a HTML.

- `npm run dev`: servidor de desarrollo
- `npm run build`: compila y prerenderiza todo en `dist/`
- `npm run lint`: revisa el código

## El recorrido del infinito (página de inicio)

Hay un solo objeto 3D: una cinta ancha en forma de ∞. Con el scroll, la cámara vuela junto a ella, como un dron, y muestra un tramo a la vez en cinco escenas: infantil, adolescentes, individual, pareja y familiar. Al final se aleja y aparece el ∞ completo, de frente, con la terapia en línea a su izquierda (debajo en celular).

- **Escenas y contenido:** `src/components/sections/Recorrido.tsx`. El arreglo `ESCENAS` es la lista editable: orden, servicio, color de la tarjeta y lugar de la tarjeta en escritorio. Los textos salen de `src/content/servicios.ts`.
- **Parte viva:** `src/components/effects/recorrido-vivo.ts`. Se descarga aparte y solo cuando el recorrido se acerca a la pantalla. Con `prefers-reduced-motion` no se carga: las escenas quedan quietas, una tras otra, con el ∞ completo al final.
- **Escenario fijo con paso por gestos:** mientras dura el recorrido, una pantalla queda fija (cada escena equivale a 100dvh de scroll, 600dvh en total). Cada gesto (rueda, trackpad, dedo o flechas) lleva la cámara a la parada siguiente en un vuelo continuo; la inercia del trackpad no se salta escenas. En la primera y la última parada, el scroll sale normal.
- **Transiciones:** los fondos se funden de una escena a otra y cada tarjeta entra con un fundido.
- **Paradas:** si el scroll queda a media escena (barra de scroll, cambio de tamaño), la cámara se asienta en la parada más cercana. Los puntos de la derecha llevan a cualquiera de ellas.

### Cómo se construye la cinta

Es WebGL sin librerías y la geometría se genera por código, sin modelos externos:

1. La curva es una lemniscata (`curva(t)`): x = A·cos t / (1 + sin² t) y z = A·sin t·cos t / (1 + sin² t). Además sube y baja un poco (`ALTO`) para que las dos vueltas se crucen en X sin tocarse.
2. A lo largo de la curva se extruye una sección ancha con bordes redondos (`seccion()`, `geometriaCinta()`).
3. La sección gira media vuelta en todo el recorrido (`GIRO = 0.5`, cinta de Möbius). Por eso en unos tramos se ve la cara y en otros el canto.

### Las 6 paradas de cámara

Están en `recorrido-vivo.ts`: las paradas 1 a 5 en `PARADAS` y la 6 en `VISTA_FINAL`. Cada una tiene una versión para pantalla horizontal (`h`) y otra para vertical (`v`, celular, con la tarjeta abajo).

Cada parada define:

| Campo | Qué controla |
| --- | --- |
| `t` | Punto del ∞ que se muestra |
| `angulo` | Posición de la cámara alrededor de la cinta, en grados (0 = a su derecha, 90 = encima, 180 = a su izquierda). Siempre de costado. |
| `distancia` | Qué tan lejos está la cámara de la cinta |
| `atras` | Cuánto se queda atrás o adelante, a lo largo de la cinta |
| `mira` | Hacia qué punto de la cinta apunta |
| `fov` | Apertura de la cámara |
| `ex`, `ey` | Cuánto se corre la imagen para dejar sitio a la tarjeta |

Entre parada y parada, cada valor sigue una curva suave por todas las paradas. Así la cámara viaja paralela a la cinta y desplazada a un costado, y nunca la atraviesa.

### Ajustes rápidos

- **Listón más ancho:** `ANCHO`, el medio ancho de la cinta.
- **Cámara más cerca:** baja la `distancia` de la parada (o su `fov`).
- **Vuelo entre paradas:** `DURACION` (segundos por gesto), `SUAVIZADO` (suavizado de la cámara) y `PAUSA_MS` (pausa que separa un gesto de la inercia del anterior).
- **Tamaño del ∞ completo:** `VISTA_FINAL.ancho`, la fracción del ancho de la pantalla (0.44 en horizontal, 0.7 en vertical).
- **Fondos de cada escena:** clases `.fondo-*` en `src/index.css`, todos en los azules del sitio:
  - infantil: azul cielo, con los juguetes;
  - adolescentes: azul oscuro, con fuegos artificiales;
  - individual: azul tenue con destellos que cambian de color despacio (`.aura` en `src/index.css`);
  - pareja: azul intenso con luciérnagas (`luciernagas()` en `recorrido-vivo.ts`);
  - familiar: el cielo del logo, de azul a lavanda, con las estrellas del hero y el árbol de la marca sobre un barranco (lo genera `python scripts/barranco.py`).
- **Tarjetas:** vidrio biselado (`.vidrio-biselado` en `src/index.css`).

## Después del recorrido (página de inicio)

- **Cielo fijo:** desde el ∞ final del recorrido hasta el árbol, un mismo cielo de azul noche a morado, con estrellas y aurora violeta, se queda quieto mientras el contenido pasa (`src/components/effects/CieloNoche.tsx`, una capa sticky). La escena final no tiene fondo propio, así no hay cortes. La aurora solo dibuja cuando el cielo se ve.
- **Quien te acompaña:** la foto de la Mtra. Lidia recortada sobre una luna como la del logo (`src/components/ui/Retrato.tsx`). Para cambiar la foto: reemplazar `lidia.webp` (686 px de ancho) y `lidia-sm.webp` (420 px), con fondo transparente.
- **Preguntas frecuentes en 3D:** `src/components/sections/Preguntas3D.tsx`. En escritorio las tarjetas llegan desde el fondo, se enfocan y se abren solas con el scroll (`INICIO`, `PASO`, `LARGO`, `ENFOQUE`, `SALIDA`); hover las enfoca y un clic las abre o cierra a mano. En celular y con reduced-motion son acordeones normales. Las respuestas viven en `PREGUNTAS` (`src/lib/content.ts`).
- **Bajo el mismo árbol:** el árbol del logo, trazado a resolución completa (`python scripts/arbol-comunidad.py`), sobre el cielo fijo; el título va detrás de la copa con parallax, como el del hero. El suelo (lomas, pasto, plantitas, flores, piedras y luciérnagas) es un mosaico SVG que se repite a lo ancho (`python scripts/suelo-comunidad.py`). Debajo, tres tarjetas de vidrio y las redes (Instagram, TikTok, YouTube, Facebook) como iconos de vidrio con una placa de color inclinada detrás. Sus enlaces se ponen en `SITE.social` (`src/lib/content.ts`), mientras estén vacíos no son enlaces.
- **Entradas de texto:** la clase `entra` (CSS ligado al scroll, sin JS); `--i` escalona elementos vecinos.

## Páginas interiores

La misma noche de la portada, sin repetir sus escenas:

- `Encabezado` (`src/components/sections/Encabezado.tsx`): migas, titular con el brillo y la entrada del hero.
- Cada página lleva la luz de su escena del ∞ (`src/lib/tinte.ts`): infantil azul cielo, adolescentes morado, pareja luz de luciérnaga, familiar verde agua. La usan las tarjetas de servicio y los destellos.
- Cielo fijo de azul noche a morado con aurora violeta (`NightSky`), títulos con `shine` y entrada `entra`, tarjetas que entran escalonadas, títulos pegados al bajar en las secciones largas y preguntas en las tarjetas de vidrio de la portada (`FaqList`).

## Agenda de citas (/agendar/)

`AgendaCitas.tsx`: el paciente elige consultorio o en línea y en una ventana sigue tres pasos (día en un calendario, hora, nombre y celular) hasta "¡Felicidades!". Las reglas están en `src/lib/agenda.ts` (todos los días de 11 a. m. a 8 p. m., sesiones de una hora, anticipación de 1 h en línea y 3 h en consultorio, hora de la Ciudad de México) y las comparte el servidor.

Con `VITE_AGENDA_API` (servidor en `servidor-citas/`, ver su README) las horas tomadas no se pueden elegir, la cita se aparta al confirmar, llega un WhatsApp de bienvenida y otro unos 20 minutos antes para confirmar. La Mtra. Lidia ve, cancela y bloquea horas en `/panel`. Sin esa variable, al confirmar se abre el mensaje con la cita para ella.

## Rendimiento

- Las estrellas son cinco SVG de fondo (no nodos en el HTML): `node scripts/svg-estaticos.mjs` los regenera desde `src/lib/estrellas.ts`.
- Cada tipo de página carga su propio JS (`src/pages/cargar.ts`) y la portada se hidrata por bloques (`PorPartes` en `Home.tsx`); lo que está lejos de la pantalla lleva `content-visibility: auto`.
- Las auroras WebGL se encienden con el primer gesto (o solas a los 6 s): `src/hooks/useDespierta.ts`.
- El parallax del hero mueve cada capa con su propio transform (sin variables CSS heredadas) y la neblina no usa `filter: blur`.
- Las animaciones infinitas se detienen cuando su sección sale de pantalla (`data-anima` + `useAmbient`).
- Barra de scroll de vidrio propia con mouse (`src/components/BarraScroll.tsx`); en celular queda la nativa.
- Recorrido del ∞: lee la posición una sola vez por cuadro, antes de escribir estilos (leer después obligaba a recalcularlos a media tarea). Lo mismo la barra de scroll y `useScrollEffect`, que además no mide nada lejos de la pantalla.
- Mientras las escenas opacas del recorrido tapan el cielo fijo, el cielo no se dibuja (`data-tapado` en `CieloNoche`). Su aurora se prepara antes, en un momento libre.
- La cinta del ∞ baja su resolución sola si los cuadros van lentos (GPU integrada, pantallas Retina).
- Trackpad: la inercia de un gesto se reconoce por la hora del evento (no la de JS, que se retrasa si la página se traba) y un gesto nuevo, por su aceleración.
- Alturas de scroll en `svh`/`lvh`, nunca `dvh`: con `dvh` la barra del celular cambiaba el largo del recorrido y la página saltaba.
- En el celular no se usa Lenis (scroll nativo).
- Los SVG nunca se incrustan como `data:` (`assetsInlineLimit` en `vite.config.ts`).
