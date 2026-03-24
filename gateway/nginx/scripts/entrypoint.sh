#!/usr/bin/env sh
set -eu

CERT_DIR="/etc/nginx/certs"
CERT_FILE="${CERT_DIR}/homelab.crt"
KEY_FILE="${CERT_DIR}/homelab.key"

SSL_CN="${SSL_CN:-homelab.local}"
SSL_SAN_DNS="${SSL_SAN_DNS:-localhost}"
SSL_SAN_IP="${SSL_SAN_IP:-127.0.0.1}"

build_san_list() {
  san="DNS:${SSL_CN}"

  for dns in $(echo "${SSL_SAN_DNS}" | tr ',' ' '); do
    clean_dns="$(echo "${dns}" | xargs)"
    if [ -n "${clean_dns}" ] && [ "${clean_dns}" != "${SSL_CN}" ]; then
      san="${san},DNS:${clean_dns}"
    fi
  done

  for ip in $(echo "${SSL_SAN_IP}" | tr ',' ' '); do
    clean_ip="$(echo "${ip}" | xargs)"
    if [ -n "${clean_ip}" ]; then
      san="${san},IP:${clean_ip}"
    fi
  done

  echo "${san}"
}

mkdir -p "${CERT_DIR}"

if [ ! -f "${CERT_FILE}" ] || [ ! -f "${KEY_FILE}" ]; then
  SAN_LIST="$(build_san_list)"
  echo "[gateway] Gerando certificado autoassinado para ${SSL_CN}"

  openssl req -x509 -nodes -newkey rsa:2048 \
    -days 3650 \
    -keyout "${KEY_FILE}" \
    -out "${CERT_FILE}" \
    -subj "/C=BR/ST=HomeLab/L=HomeLab/O=HomeLab/OU=Gateway/CN=${SSL_CN}" \
    -addext "subjectAltName=${SAN_LIST}"
fi

echo "[gateway] Substituindo variáveis no nginx config..."

envsubst '${DOMAIN}' \
  < /etc/nginx/conf.d/default.conf.template \
  > /etc/nginx/conf.d/default.conf

nginx -t
exec nginx -g 'daemon off;'
