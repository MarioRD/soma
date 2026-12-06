# Servidor de citas de Soma

Cloudflare Worker con una base D1. Aparta las horas (una sola cita por hora, aunque dos personas confirmen al mismo tiempo), apunta cada cita en el Google Calendar de la psicóloga (mtra.lidia@psico-soma.com), manda los mensajes de WhatsApp y tiene el panel de la Mtra. Lidia. Las reglas de horario son las de la web (`src/lib/agenda.ts`).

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
   npx wrangler deploy                        # queda en https://citas.psico-soma.com
   ```
3. Al publicar la web, la variable de build `VITE_AGENDA_API` va con `https://citas.psico-soma.com`.

Panel de la Mtra. Lidia: `<dirección>/panel` (usuario `lidia`). Ahí ve las citas próximas, las cancela (la hora se libera) y bloquea horas o días completos. Se puede guardar en la pantalla de inicio del celular.

## Google Calendar

Sin estos valores todo funciona menos el calendario.

1. Con la cuenta de Google de soporte@psico-soma.com (dueña del proyecto y de la clave), en console.cloud.google.com: crear el proyecto `soma-citas`, habilitar **Google Calendar API** y crear la cuenta de servicio `worker-citas` (sin roles). En **Claves → Agregar clave → JSON** se descarga la clave. No subirla al repo.
2. En el Google Calendar de cada psicólogo (hoy mtra.lidia@psico-soma.com) → Configuración → el calendario → **Compartir con personas específicas**: agregar el correo de la cuenta de servicio (`worker-citas@….iam.gserviceaccount.com`) con **Hacer cambios en eventos**.
3. `npx wrangler secret put GOOGLE_CUENTA < ruta/a/la-clave.json`. El id del calendario ya está en `wrangler.toml` (`GCAL_ID`).

Cada cita crea un evento de una hora con nombre, celular y enlace de WhatsApp del paciente. Si se cancela desde el panel, el evento se borra.

## WhatsApp (bienvenida y recordatorio)

Sin estos secretos todo funciona menos los mensajes.

1. En Meta Business, agregar el número 56 3402 6000 a WhatsApp Cloud API (con la opción de seguir usándolo en la app de WhatsApp Business, si Meta la ofrece para el número).
2. Crear y esperar la aprobación de estas plantillas (categoría Utilidad, idioma es_MX):
   - `cita_bienvenida` — "Hola {{1}}, ¡qué gusto que te hayas regalado este espacio! Tu cita en Soma quedó agendada el {{2}}. {{3}} Si necesitas cambiarla, responde a este mensaje. Te esperamos con calma, Mtra. Lidia Dorantes"
   - `cita_recordatorio` — "Hola {{1}}, tu cita en Soma es en {{2}} ({{3}}). ¿Nos confirmas tu asistencia?" con botones de respuesta rápida "Confirmo" y "Necesito cambiarla"
   - `cita_nueva` (aviso para la Mtra. Lidia, opcional) — "Nueva cita en Soma. {{1}}, celular {{2}}, el {{3}}."
3. `npx wrangler secret put WA_TOKEN`, `WA_NUMERO_ID` y, si quiere el aviso en su celular personal, `LIDIA_TEL`.

El recordatorio sale unos 30 minutos antes (entre 25 y 30, porque el cron corre cada 5 minutos). Las respuestas llegan al WhatsApp del consultorio; si alguien no confirma, la Mtra. Lidia le llama.
