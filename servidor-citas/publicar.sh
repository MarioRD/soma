#!/usr/bin/env bash
# Publica el servidor de citas en Cloudflare (se puede volver a correr sin problema).
#   bash servidor-citas/publicar.sh                       primera vez o actualizar
#   bash servidor-citas/publicar.sh ~/ruta/clave.json     además carga la clave de Google Calendar
set -euo pipefail
cd "$(dirname "$0")"

echo "▸ Sesión de Cloudflare"
npx wrangler whoami >/dev/null 2>&1 || npx wrangler login

if grep -q PEGAR_AQUI wrangler.toml; then
  echo "▸ Base de datos D1"
  npx wrangler d1 create soma-citas || echo "  (ya existía, la reutilizo)"
  id=$(npx wrangler d1 list --json | node -e '
    let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
      const db = JSON.parse(s).find((x) => x.name === "soma-citas"); console.log(db ? db.uuid : "") })')
  if [ -z "$id" ]; then echo "No encontré la base soma-citas. Copia su id a wrangler.toml a mano."; exit 1; fi
  perl -pi -e "s/PEGAR_AQUI_EL_ID_QUE_DA_wrangler_d1_create/$id/" wrangler.toml
  echo "  database_id = $id (guardado en wrangler.toml)"
  npx wrangler d1 execute soma-citas --remote --file=schema.sql
  echo "▸ Contraseña del panel de la Mtra. Lidia (usuario: lidia)"
  npx wrangler secret put ADMIN_CLAVE
fi

if [ "${1:-}" != "" ]; then
  echo "▸ Clave de Google Calendar"
  npx wrangler secret put GOOGLE_CUENTA < "$1"
fi

echo "▸ Publicando"
npx wrangler deploy
echo "Listo: https://citas.psico-soma.com  ·  panel: https://citas.psico-soma.com/panel"
