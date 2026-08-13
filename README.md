# trip-pip-frontend

Веб-интерфейс Trip-Pip для браузера на десктопе. Чистые HTML/CSS/JS с ES-модулями,
без сборщика и без фреймворков — файлы отдаются браузеру как есть.

## Запуск в разработке

Бэкенд и фронтенд должны работать за одним origin (сессия хранится в
`HttpOnly`-cookie, а бэкенд не поддерживает CORS), поэтому локально поднимается
общий прокси через [Caddy](https://caddyserver.com/).

1. Бэкенд (`trip-pip-backend`), с выключенным `Secure`-флагом cookie для http://localhost:

   ```bash
   cd ../trip-pip-backend
   SECURE_COOKIES=false \
   DATABASE_URL=postgres://... \
   BOOTSTRAP_AGENCY_NAME="..." \
   BOOTSTRAP_USER_EMAIL="..." \
   BOOTSTRAP_USER_PASSWORD="..." \
     go run ./cmd/api
   ```

2. Прокси фронтенда — поднимает `/api/*` на бэкенд (`127.0.0.1:8080`), всё
   остальное отдаёт как статику из этого репозитория:

   ```bash
   caddy run --config dev/Caddyfile
   ```

3. Открыть `http://localhost:3000`.

Не открывайте `index.html` напрямую и не поднимайте статику на отдельном порту
без прокси — cookie сессии не будет работать так же, как в проде (другой origin).

## Тесты

```bash
npm test
```

Юнит-тесты покрывают чистую логику (роутер, форматирование, валидация,
пагинация, разбор ошибок API-клиента) без зависимостей от DOM/сети.

## Структура

- `index.html` — единственная точка входа, монтирует `js/app.js` как модуль.
- `css/` — `tokens.css` (переменные), `base.css` (reset), `layout.css` (каркас),
  `components.css` (переиспользуемые компоненты).
- `js/api/` — `client.js` — единственное место, знающее про `fetch` и конверт
  ошибок бэкенда; остальные файлы — тонкие обёртки по доменам.
- `js/ui/` — переиспользуемые компоненты (таблица, форма, модалка, тост).
- `js/pages/` — страницы приложения.
- `js/router.js` — минимальный клиентский роутер на History API.

## Продакшн

Фронтенд и бэкенд разворачиваются на одном origin — `app.trippip.ru`.
`Dockerfile` собирает образ на основе `caddy:2.11-alpine`: внутрь копируется
статика сайта и прод-конфиг `deploy/Caddyfile` (по духу совпадает с
`dev/Caddyfile`, только `reverse_proxy` смотрит на `backend:8080` — имя
контейнера бэкенда в общей Docker-сети `trip-pip-network` — вместо
`127.0.0.1:8080`).

**Важно:** на боевом хосте порты 80/443 держит не этот контейнер, а уже
существующий общий Traefik (`/home/mr17dom1/projects/house/traefik`),
который обслуживает несколько других проектов на этой же машине. Поэтому
Caddy здесь работает только как внутренний HTTP-сервис на `:80`
(`auto_https off`, адреса в Caddyfile с явной схемой `http://`) — TLS,
порты 80/443 и сертификат Let's Encrypt для `app.trippip.ru`/`trippip.ru`/
`www.trippip.ru` берёт на себя Traefik по Docker-лейблам на сервисе
`frontend` в `docker-compose.yml`. Контейнер подключается сразу к двум
сетям: `housekpr-network` (чтобы Traefik его обнаружил) и
`trip-pip-network` (чтобы достучаться до `backend:8080`). Порт в лейбле
Traefik закреплён явно (`loadbalancer.server.port=80`) — у образа Caddy
дополнительно EXPOSE'ится порт `2019` (admin API без аутентификации), и
без явного указания порта Traefik мог бы выбрать его вместо `80`.

`trippip.ru` и `www.trippip.ru` пока временно редиректят на
`app.trippip.ru` — отдельный лендинг ещё не сделан.

Деплой — через GitHub Actions (`.github/workflows/build-and-deploy-frontend.yml`):
push в `master` собирает и публикует образ в Docker Hub, затем разворачивает
его на том же Ubuntu-сервере, что и бэкенд, с автоматическим рол-бэком при
неудачном health-check. Требуемые GitHub Secrets: `DOCKER_USERNAME`,
`DOCKER_TOKEN`, `DEPLOY_HOST_IP`, `DEPLOY_HOST_USERNAME`, `DEPLOY_HOST_KEY`,
`DEPLOY_HOST_PROJECT_PATH` (свой каталог на сервере, отдельный от бэкенда).

Контейнер бэкенда не публикует порт на хосте — доступен только по имени
`backend` внутри `trip-pip-network`. Порты 80/443 наружу публикует только
Traefik, общий для всех проектов на хосте.
