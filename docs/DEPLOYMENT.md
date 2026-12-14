# Развёртывание

Схема развёртывания на Linux-сервере: [`deployment-scheme.png`](deployment-scheme.png) (исходник `deployment-scheme.mmd`).

## 1. Render (облачная платформа)

1. Загрузите проект в репозиторий GitHub (файл `.env` не коммитить).
2. В Render: **New + → Blueprint**, выберите репозиторий. Render прочитает [`render.yaml`](../render.yaml) и создаст веб-сервис и базу PostgreSQL.
3. В настройках сервиса задайте `SEED_ADMIN_PASSWORD` (в `render.yaml` она помечена `sync: false`) и при желании `SEED_ADMIN_EMAIL`.
4. Дождитесь сборки. Команда сборки: `npm ci && npx prisma generate && npx prisma migrate deploy && node prisma/seed.js`. Миграции применяются при каждом деплое, seed идемпотентен (создаёт только отсутствующие данные).
5. Проверьте `https://<имя>.onrender.com/api/health` и откройте корень сайта.

Особенности Render:
- `DATABASE_URL` подставляется автоматически из базы данных, `PORT` задаёт сама платформа.
- Диск бесплатного плана временный: **загруженные изображения пропадают при каждом перезапуске и деплое**. Для постоянного хранения нужен Render Disk (платный) или внешнее хранилище.
- Бесплатный сервис «засыпает» при простое, первый запрос после паузы медленный.
- Если подключаетесь к базе снаружи, в строку подключения нужно добавить `?sslmode=require`.

## 3. Контрольный список обновления и проверки API

**До обновления**
- [ ] Тесты в GitHub Actions на нужном коммите зелёные.
- [ ] Если есть миграции, сделана копия базы: `pg_dump -U shop shop_db > backup-$(date +%F).sql`.
- [ ] Запомнен текущий коммит (`git rev-parse HEAD`) для отката.

**Обновление**
- [ ] `git pull --ff-only`
- [ ] `npm ci --omit=dev` (после установки автоматически выполняется `prisma generate`)
- [ ] `npx prisma migrate deploy`
- [ ] `sudo systemctl restart shop-api`
- [ ] `systemctl is-active shop-api` отвечает `active`

**Проверка после развёртывания (smoke-тест)**: `./deploy/smoke-test.sh https://<адрес>`
- [ ] `GET /api/health` → 200, `database: up`
- [ ] `GET /api/products` → 200
- [ ] `GET /api/categories` → 200
- [ ] `GET /api/products/99999999` → 404
- [ ] `GET /api/orders/my` без токена → 401
- [ ] `POST /api/products` без токена → 401
- [ ] `GET /` → 200, открывается клиентское приложение
- [ ] Вручную: вход администратором, создание заказа, загрузка изображения товара
- [ ] В `journalctl -u shop-api` нет ошибок

**Откат**: `git checkout <прежний коммит> && npm ci --omit=dev && sudo systemctl restart shop-api`. Если миграция уже применена и несовместима со старым кодом, восстановите базу из копии.
