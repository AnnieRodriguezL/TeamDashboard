#!/usr/bin/env bash
# Deja la app lista y la abre. Uso:  bash iniciar.sh
# - La primera vez pide tus datos y crea el .env.
# - Las siguientes veces solo arranca la app.
set -euo pipefail
cd "$(dirname "$0")"

verde() { printf '\033[32m%s\033[0m\n' "$*"; }
amarillo() { printf '\033[33m%s\033[0m\n' "$*"; }
rojo() { printf '\033[31m%s\033[0m\n' "$*"; }
titulo() { printf '\n\033[1m== %s ==\033[0m\n' "$*"; }

# Escribe CLAVE=valor en .env (reemplaza la línea si existe).
set_env() {
  local key="$1" val="$2" tmp
  tmp=$(mktemp)
  awk -v k="$key" -v v="$val" 'BEGIN{done=0} $0 ~ "^"k"=" {print k"="v; done=1; next} {print} END{if(!done) print k"="v}' .env >"$tmp"
  mv "$tmp" .env
}
get_env() { grep -E "^$1=" .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d "'\"" || true; }

# ---------- 1. Node.js ----------
titulo "1. Node.js"
if ! command -v node >/dev/null 2>&1; then
  rojo "No tienes Node.js. Instálalo (versión 20 o superior) desde https://nodejs.org y vuelve a ejecutar este script."
  exit 1
fi
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
if [ "$NODE_MAJOR" -lt 20 ]; then
  rojo "Tienes Node $(node -v). Se necesita la versión 20 o superior (https://nodejs.org)."
  exit 1
fi
verde "Node $(node -v) ✔"

# ---------- 2. Dependencias ----------
titulo "2. Dependencias"
# Si node_modules vino copiado en un .zip, pierde los permisos de ejecución: se reinstala desde cero.
if [ -d node_modules ] && [ ! -x node_modules/.bin/next ]; then
  amarillo "node_modules está dañado (probablemente vino en un .zip). Reinstalando…"
  rm -rf node_modules .next
fi
# También si package-lock.json cambió desde la última instalación (dependencias nuevas al actualizar el código).
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm install --no-fund --no-audit
  touch node_modules/.package-lock.json
fi
verde "Dependencias listas ✔"

# ---------- 3. Configuración (.env) ----------
titulo "3. Configuración"
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Primera vez: vamos a crear tu .env."
  echo
  echo "Token de Azure DevOps (PAT). Créalo en https://dev.azure.com/Linktic/_usersSettings/tokens"
  echo "con permisos 'Work Items: Read & Write' y 'Code: Read'. No se mostrará al escribirlo."
  read -r -s -p "AZDO_PAT: " PAT; echo
  set_env AZDO_PAT "$PAT"

  echo
  echo "Tu nombre para la tarea diaria (Actividades_DD_Mes_<Nombre_Apellido>), p. ej. Juan_Perez"
  read -r -p "AZDO_DAILY_SUFFIX: " SUFFIX
  set_env AZDO_DAILY_SUFFIX "${SUFFIX// /_}"

  set_env GOOGLE_CALENDAR_SCRIPT_TOKEN "$(node -e 'console.log(require("crypto").randomBytes(24).toString("hex"))')"
  verde ".env creado ✔"
else
  verde ".env ya existe ✔ (para empezar de cero, bórralo y vuelve a ejecutar)"
fi

# Avisos de lo que falta configurar
[ -z "$(get_env AZDO_PAT)" ] && rojo "Falta AZDO_PAT en .env: sin él no se puede leer Azure DevOps."
[ -z "$(get_env AZDO_DAILY_SUFFIX)" ] && rojo "Falta AZDO_DAILY_SUFFIX en .env."
if [ -z "$(get_env GOOGLE_CALENDAR_SCRIPT_URL)" ]; then
  TOKEN=$(get_env GOOGLE_CALENDAR_SCRIPT_TOKEN)
  if [ -z "$TOKEN" ]; then
    TOKEN=$(node -e 'console.log(require("crypto").randomBytes(24).toString("hex"))')
    set_env GOOGLE_CALENDAR_SCRIPT_TOKEN "$TOKEN"
  fi
  sed "s|PEGA_AQUI_EL_TOKEN_DEL_ENV|$TOKEN|" scripts/calendar-apps-script.js > mi-calendar-apps-script.js
  amarillo "Reuniones de Google Calendar: aún sin configurar (opcional)."
  amarillo "  1. Abre https://script.google.com → Nuevo proyecto y pega TODO el archivo mi-calendar-apps-script.js"
  amarillo "     (ya lleva tu token; está en esta carpeta)."
  amarillo "  2. Implementar → Nueva implementación → Aplicación web · Ejecutar como: Yo · Acceso: Cualquier usuario de Linktic"
  amarillo "  3. Copia la URL que termina en /exec en GOOGLE_CALENDAR_SCRIPT_URL del .env"
fi
[ -z "$(get_env GOOGLE_CHAT_WEBHOOK_URL)" ] && amarillo "Google Chat: falta GOOGLE_CHAT_WEBHOOK_URL (opcional, para 'Notificar estado de bugs')."

# ---------- 4. Conector de RIPOR ----------
titulo "4. RIPOR"
if [ -f "$HOME/ripor-mcp.mjs" ]; then
  verde "Conector de RIPOR instalado ✔"
else
  amarillo "Falta el conector de RIPOR (para 'Registrar horas en Riport')."
  read -r -p "¿Descargarlo ahora desde ripor.co? [s/N] " R
  if [[ "$R" =~ ^[sS] ]]; then
    curl -fsSL https://ripor.co/descargas/ripor-mcp.mjs -o "$HOME/ripor-mcp.mjs"
    echo "Comprueba que este código coincida con el que muestra ripor.co:"
    shasum -a 256 "$HOME/ripor-mcp.mjs"
    echo "Ahora inicia sesión con tu cuenta de Google de Linktic:"
    node "$HOME/ripor-mcp.mjs" login
  fi
fi

# ---------- 5. Arrancar ----------
titulo "5. Arrancando"
PORT="${PORT:-3000}"
verde "Abre http://localhost:$PORT  (Ctrl+C para detener)"
( sleep 4; command -v open >/dev/null && open "http://localhost:$PORT" || command -v xdg-open >/dev/null && xdg-open "http://localhost:$PORT" ) >/dev/null 2>&1 &
exec npm run dev -- -p "$PORT"
