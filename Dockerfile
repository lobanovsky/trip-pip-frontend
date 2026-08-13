FROM caddy:2.11-alpine

ARG VERSION=dev

# Статический сайт без сборки — копируем как есть.
COPY index.html /usr/share/caddy/index.html
COPY css/ /usr/share/caddy/css/
COPY js/ /usr/share/caddy/js/

# Метка версии для проверки деплоя — читается из файловой системы контейнера,
# не по HTTP: automatic HTTPS в Caddy безусловно редиректит http:80 → https,
# так что curl самого себя по HTTP изнутри контейнера не сработает.
RUN echo "$VERSION" > /usr/share/caddy/build-sha.txt

COPY deploy/Caddyfile /etc/caddy/Caddyfile

# Admin API на 127.0.0.1:2019 отвечает сразу при старте процесса,
# независимо от DNS/ACME-состояния — в отличие от :80/:443.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --spider http://127.0.0.1:2019/config/ || exit 1
