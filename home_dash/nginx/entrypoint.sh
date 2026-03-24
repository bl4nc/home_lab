#!/usr/bin/env sh
set -eu

CERT_PATH="/etc/nginx/certs/homelab.crt"
KEY_PATH="/etc/nginx/certs/homelab.key"
SSL_CN="${SSL_CN:-homelab.local}"

if [ ! -f "$CERT_PATH" ] || [ ! -f "$KEY_PATH" ]; then
  echo "[nginx] Gerando certificado autoassinado para ${SSL_CN}"
  mkdir -p /etc/nginx/certs

  openssl req -x509 -nodes -newkey rsa:2048 \
    -days 3650 \
    -keyout "$KEY_PATH" \
    -out "$CERT_PATH" \
    -subj "/C=BR/ST=HomeLab/L=HomeLab/O=HomeLab/OU=Infra/CN=${SSL_CN}" \
    -addext "subjectAltName=DNS:${SSL_CN},DNS:localhost,IP:127.0.0.1"
fi

echo "[nginx] Iniciando reverse proxy"
exec nginx -g 'daemon off;'
