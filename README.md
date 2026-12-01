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
  - individual: azul tenue con destellos que cambian de color despacio (`.destello`);
  - pareja: azul intenso con luciérnagas (`luciernagas()` en `recorrido-vivo.ts`);
  - familiar: el cielo del logo, de azul a lavanda, con las estrellas del hero y el árbol de la marca sobre un barranco (lo genera `python scripts/barranco.py`).
- **Tarjetas:** vidrio biselado (`.vidrio-biselado` en `src/index.css`).
