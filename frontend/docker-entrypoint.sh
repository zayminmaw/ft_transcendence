#!/bin/sh
set -e

case "${FRONTEND_HTTPS_PORT:-443}" in
	443) HTTPS_PORT_SUFFIX='' ;;
	*) HTTPS_PORT_SUFFIX=":${FRONTEND_HTTPS_PORT}" ;;
esac
export HTTPS_PORT_SUFFIX
envsubst '${HTTPS_PORT_SUFFIX}' < /etc/nginx/default.conf.template > /etc/nginx/conf.d/default.conf

# Generate a self-signed certificate on first start unless one is already there.
mkdir -p /etc/nginx/ssl
if [ ! -f /etc/nginx/ssl/server.crt ] || [ ! -f /etc/nginx/ssl/server.key ]; then
	echo "Generating self-signed SSL/TLS certificate for localhost..."
	openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
		-keyout /etc/nginx/ssl/server.key \
		-out /etc/nginx/ssl/server.crt \
		-subj "/CN=localhost" \
		-addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
fi

exec "$@"

