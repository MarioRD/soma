# Servidor de citas de Soma

Cloudflare Worker con una base D1. Aparta las horas (una sola cita por hora, aunque dos personas confirmen al mismo tiempo), manda los mensajes de WhatsApp y tiene el panel de la Mtra. Lidia. Las reglas de horario son las de la web (`src/lib/agenda.ts`).

## Probar sin Cloudflare

```sh
node servidor-citas/prueba/prueba.ts   # pruebas automáticas
node servidor-citas/prueba/local.ts    # servidor en http://localhost:8787 (panel: lidia / local)
VITE_AGENDA_API=http://localhost:8787 npm run dev
```

## Ponerlo en línea (una sola vez)

1. Crear una cuenta gratuita en Cloudflare.
2. En esta carpeta:
   ```sh
   npx wrangler login
   npx wrangler d1 create soma-citas          # copiar el database_id a wrangler.toml
   npx wrangler d1 execute soma-citas --remote --file=schema.sql
   npx wrangler secret put ADMIN_CLAVE        # contraseña del panel
   npx wrangler deploy                        # da la dirección, p. ej. https://soma-citas.<cuenta>.workers.dev
   ```
3. En GitHub, variable del repositorio `VITE_AGENDA_API` con esa dirección, y volver a publicar el sitio.

Panel de la Mtra. Lidia: `<dirección>/panel` (usuario `lidia`). Ahí ve las citas próximas, las cancela (la hora se libera) y bloquea horas o días completos. Se puede guardar en la pantalla de inicio del celular.

## WhatsApp (bienvenida y recordatorio)

Sin estos secretos todo funciona menos los mensajes.

1. En Meta Business, agregar el número 56 3402 6000 a WhatsApp Cloud API (con la opción de seguir usándolo en la app de WhatsApp Business, si Meta la ofrece para el número).
2. Crear y esperar la aprobación de estas plantillas (categoría Utilidad, idioma es_MX):
   - `cita_bienvenida` — "Hola {{1}}, ¡qué gusto que te hayas regalado este espacio! Tu cita en Soma quedó agendada el {{2}}. {{3}} Si necesitas cambiarla, responde a este mensaje. Te esperamos con calma, Mtra. Lidia Dorantes"
   - `cita_recordatorio` — "Hola {{1}}, tu cita en Soma es en {{2}} ({{3}}). ¿Nos confirmas tu asistencia?" con botones de respuesta rápida "Confirmo" y "Necesito cambiarla"
   - `cita_nueva` (aviso para la Mtra. Lidia, opcional) — "Nueva cita en Soma. {{1}}, celular {{2}}, el {{3}}."
3. `npx wrangler secret put WA_TOKEN`, `WA_NUMERO_ID` y, si quiere el aviso en su celular personal, `LIDIA_TEL`.

El recordatorio sale unos 20 minutos antes. Las respuestas llegan al WhatsApp del consultorio; si alguien no confirma, la Mtra. Lidia le llama.
