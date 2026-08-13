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
`dev/Caddyfile`, только домен вместо `:3000` и `reverse_proxy` смотрит на
`backend:8080` — имя контейнера бэкенда в общей Docker-сети
`trip-pip-network` — вместо `127.0.0.1:8080`). Caddy сам получает
TLS-сертификат Let's Encrypt и отдаёт статику + проксирует `/api/*`.

`trippip.ru` и `www.trippip.ru` пока временно редиректят на
`app.trippip.ru` — отдельный лендинг ещё не сделан.

Деплой — через GitHub Actions (`.github/workflows/build-and-deploy-frontend.yml`):
push в `master` собирает и публикует образ в Docker Hub, затем разворачивает
его на том же Ubuntu-сервере, что и бэкенд, с автоматическим рол-бэком при
неудачном health-check. Требуемые GitHub Secrets: `DOCKER_USERNAME`,
`DOCKER_TOKEN`, `DEPLOY_HOST_IP`, `DEPLOY_HOST_USERNAME`, `DEPLOY_HOST_KEY`,
`DEPLOY_HOST_PROJECT_PATH` (свой каталог на сервере, отдельный от бэкенда).

Контейнер бэкенда не публикует порт на хосте — доступен только по имени
`backend` внутри `trip-pip-network`; наружу (80/443) публикует только этот,
фронтенд-контейнер.
