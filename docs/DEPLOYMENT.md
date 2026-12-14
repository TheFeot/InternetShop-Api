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

## 2. Ubuntu Server (systemd + Nginx)

### Первоначальная настройка

```bash
# Пакеты
sudo apt update && sudo apt install -y nginx postgresql git curl ufw
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs

# Пользователь для приложения и папка
sudo useradd --system --create-home --shell /usr/sbin/nologin shop
sudo mkdir -p /opt/shop-api && sudo chown shop:shop /opt/shop-api

# База данных
sudo -u postgres psql -c "CREATE USER shop WITH PASSWORD 'STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE shop_db OWNER shop;"

# Код и зависимости
sudo -u shop git clone <URL репозитория> /opt/shop-api
cd /opt/shop-api && sudo -u shop npm ci --omit=dev

# Настройки (секреты только здесь, не в репозитории)
sudo cp deploy/env.production.example /etc/shop-api.env
sudo nano /etc/shop-api.env            # подставить пароль БД, JWT_SECRET, пароль администратора
sudo chown root:shop /etc/shop-api.env && sudo chmod 640 /etc/shop-api.env

# Миграции и начальные данные
sudo -u shop bash -c 'set -a; . /etc/shop-api.env; set +a; npx prisma migrate deploy && node prisma/seed.js'

# systemd
sudo cp deploy/shop-api.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now shop-api
sudo systemctl status shop-api

# Nginx
sudo cp deploy/nginx-shop-api.conf /etc/nginx/sites-available/shop-api
sudo ln -s /etc/nginx/sites-available/shop-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Файрвол
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

Секрет JWT: `openssl rand -hex 48`. HTTPS: `sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx -d <домен>`.

Чтобы скрипт обновления мог перезапускать сервис без пароля, добавьте через `sudo visudo -f /etc/sudoers.d/shop`:

```
shop ALL=(root) NOPASSWD: /usr/bin/systemctl restart shop-api
```

Полезные команды: `journalctl -u shop-api -f` (логи), `sudo systemctl restart shop-api`.

### Порядок обновления

Автоматически: `sudo -u shop /opt/shop-api/deploy/update.sh`. Скрипт выполняет те же шаги, что и контрольный список ниже, и при неудачном smoke-тесте откатывается на предыдущий коммит.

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

## 4. Сравнение Render и VPS

| | Render | Ubuntu VPS |
|---|---|---|
| Настройка | Автоматическая по `render.yaml`, минуты | Вручную: пакеты, пользователь, БД, systemd, Nginx |
| Деплой | Автоматически при `push` | `git pull` + `update.sh` (или CI) |
| HTTPS | Из коробки | Certbot / Let's Encrypt |
| База данных | Управляемая, бэкапы платформы | Своя PostgreSQL, бэкапы на вас |
| Файлы (фото) | Временный диск на бесплатном плане | Постоянный диск сервера |
| Контроль | Ограничен платформой | Полный (доступ к ОС, логам, настройкам) |
| Обслуживание | Минимальное | Обновления ОС, безопасность, мониторинг |
| Стоимость | Бесплатный план с ограничениями | Оплата сервера |
