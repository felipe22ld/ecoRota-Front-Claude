#!/usr/bin/env bash
# Abre um túnel público (Cloudflare, gratuito, sem conta) para a API local na porta 5080
# e grava o endereço gerado no vercel.json. Deixe este terminal aberto enquanto o site estiver em uso.
#
# Uso: ./scripts/tunnel.sh        (a partir da pasta frontend)
# Depois: npx vercel --prod       (publica com o endereço novo)
set -euo pipefail

cd "$(dirname "$0")/.."
API_PORT="${API_PORT:-5080}"
LOG="$(mktemp -t ecorota-tunnel)"

if ! curl -s -o /dev/null "http://localhost:${API_PORT}/api/disposal-points"; then
  echo "A API não respondeu em http://localhost:${API_PORT}. Suba a API primeiro:"
  echo "  dotnet run --project ../src/EcoRota.Api --launch-profile http"
  exit 1
fi

cloudflared tunnel --no-autoupdate --url "http://localhost:${API_PORT}" >"$LOG" 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; rm -f "$LOG"' EXIT

echo "Abrindo o túnel..."
URL=""
for _ in $(seq 1 60); do
  URL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG" | head -1 || true)"
  [ -n "$URL" ] && break
  sleep 1
done
if [ -z "$URL" ]; then
  echo "Não foi possível abrir o túnel. Log:"; cat "$LOG"; exit 1
fi

# Troca o destino das rotas /api e /uploads no vercel.json pelo endereço novo.
sed -E -i '' "s#https://[a-zA-Z0-9-]+\.trycloudflare\.com#${URL}#g" vercel.json

echo
echo "Túnel ativo: ${URL}  ->  http://localhost:${API_PORT}"
echo "vercel.json atualizado. Se o endereço mudou, publique de novo:  npx vercel --prod"
echo "Deixe este terminal aberto. Ctrl+C fecha o túnel."
wait $PID
