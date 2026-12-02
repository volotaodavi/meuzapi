#!/bin/sh
# Descobre o endereço atual do túnel da Cloudflare e avisa a MeuZapi.
# Repete a cada 30s; reenvia quando muda e, por segurança, a cada ~10 min.
# Também dispara os lembretes automáticos da aula a cada ~10 min.
[ -z "$MEUZAPI_URL" ] || [ -z "$INFRA_KEY" ] && { echo "Defina MEUZAPI_URL e INFRA_KEY no .env"; sleep 300; exit 1; }
ultimo=""
voltas=0
while true; do
  # 1) endereço de métricas do cloudflared; 2) se falhar, o log
  host=$(curl -s -m 5 http://tunel:2000/quicktunnel | sed -n 's/.*"hostname":"\([^"]*\)".*/\1/p')
  [ -z "$host" ] && host=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' /logs/cloudflared.log 2>/dev/null | tail -1 | sed 's#https://##')
  voltas=$((voltas + 1))
  if [ -n "$host" ] && { [ "$host" != "$ultimo" ] || [ $((voltas % 20)) -eq 0 ]; }; then
    if curl -sf -m 15 -X POST "${MEUZAPI_URL%/}/api/infra/endereco" \
         -H "Content-Type: application/json" -H "x-infra-key: $INFRA_KEY" \
         -d "{\"url\":\"https://$host\"}" >/dev/null; then
      [ "$host" != "$ultimo" ] && echo "$(date '+%F %T') MeuZapi avisada: https://$host"
      ultimo="$host"
    else
      echo "$(date '+%F %T') não consegui avisar a MeuZapi em $MEUZAPI_URL (vou tentar de novo)"
    fi
  fi
  # A cada ~10 min (deslocado do aviso de endereço): pede à MeuZapi para mandar os lembretes da aula
  if [ $((voltas % 20)) -eq 10 ]; then
    curl -sf -m 50 -X POST "${MEUZAPI_URL%/}/api/infra/lembretes" -H "x-infra-key: $INFRA_KEY" >/dev/null \
      || echo "$(date '+%F %T') lembretes: MeuZapi não respondeu (tento de novo em 10 min)"
  fi
  sleep 30
done
