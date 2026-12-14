# Internet Shop API

REST API интернет-магазина с клиентским приложением. Учебная практика по модулю ПМ 4 «Разработка браузерных приложений».

**Стек:** Node.js 22 LTS, Express 5, PostgreSQL, Prisma ORM 7, JWT, argon2 (современная замена bcrypt), Jest, Supertest, GitHub Actions.

**Возможности:** каталог с фильтрами, поиском, сортировкой и пагинацией · регистрация и вход по JWT · корзина и заказы · роли `user` и `admin` · загрузка изображений товаров · клиент на HTML/CSS/JavaScript, который раздаёт сам сервер.

## Быстрый старт

Нужны Node.js 22+ и PostgreSQL.

```bash
# 1. Установить зависимости (создаст node_modules и сгенерирует Prisma Client)
npm install

# 2. Создать файл настроек и заполнить его (DATABASE_URL, JWT_SECRET и т.д.)
cp .env.example .env            # Windows: copy .env.example .env

# 3. Создать пустую базу данных в PostgreSQL
#    psql -U postgres -c "CREATE DATABASE shop_db;"

# 4. Применить миграции и заполнить базу тестовыми данными
npx prisma migrate deploy
npm run seed

# 5. Запустить
npm run dev      # с автоперезапуском (nodemon)
npm start        # обычный запуск
```

Откройте <http://localhost:3000>: клиент и API работают на одном адресе.

Если `node_modules` удалена (например, перед архивированием), достаточно снова выполнить `npm install` (или `npm ci`: строго по `package-lock.json`). Prisma Client создаётся автоматически после установки, отдельно ничего запускать не нужно. Если вы вручную меняли `prisma/schema.prisma`, выполните `npx prisma generate`.

### Тестовые учётные записи (создаёт seed)

| Роль | Email | Пароль |
|---|---|---|
| Администратор | `admin@shop.local` | `Admin12345!` |
| Покупатель | `user@shop.local` | `User12345!` |

Адрес и пароль администратора можно задать переменными `SEED_ADMIN_EMAIL` и `SEED_ADMIN_PASSWORD`. В production пароль обязателен, а тестовый покупатель не создаётся. Через регистрацию можно получить только роль `user`.

## Переменные окружения

Все настройки читаются из окружения, шаблон лежит в [`.env.example`](.env.example). Файл `.env` в репозиторий не попадает.

| Переменная | Обязательна | Описание |
|---|---|---|
| `DATABASE_URL` | да | Строка подключения к PostgreSQL |
| `JWT_SECRET` | да | Секрет подписи токенов (не короче 32 символов) |
| `JWT_ISSUER`, `JWT_AUDIENCE` | да | Издатель и аудитория токена |
| `JWT_EXPIRES_IN` | нет | Срок жизни токена, по умолчанию `15m` |
| `PORT` | нет | Порт сервера, по умолчанию `3000` |
| `FRONTEND_ORIGIN` | нет | Адреса клиента для CORS через запятую. Пусто = CORS выключен (клиент с того же адреса) |
| `UPLOAD_DIR` | нет | Папка изображений, по умолчанию `storage/product-images` |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | для seed | Учётная запись администратора |

Сервер не стартует, если не заданы обязательные переменные или недоступна база данных.

## Структура проекта

```
src/
  app.js            сборка Express-приложения (без listen, чтобы его можно было тестировать)
  server.js         запуск, проверка БД, корректная остановка по SIGTERM
  config/           переменные окружения, клиент Prisma
  routes/           URL и цепочки middleware
  controllers/      разбор запроса и формирование ответа (без бизнес-логики)
  services/         вся бизнес-логика и работа с базой
  middleware/       авторизация, роли, валидация, rate limit, загрузка файлов, ошибки
  validators/       правила express-validator
  utils/            HttpError, генерация имён файлов
prisma/             schema.prisma, миграции, seed.js
frontend/           клиентское приложение (HTML/CSS/JavaScript, ES-модули)
tests/              unit/ (Jest) и integration/ (Jest + Supertest)
deploy/             systemd, Nginx, скрипты обновления и smoke-теста
docs/               ER-диаграмма, схема развёртывания, инструкция по деплою
.github/workflows/  CI
```

## API

Базовый путь `/api`. Тело запросов и ответов в JSON. Защищённые маршруты требуют заголовок `Authorization: Bearer <accessToken>`. Ошибки приходят в виде `{ "error": "сообщение" }`, ошибки валидации дополнительно содержат `details`.

| Метод | Путь | Доступ | Описание | Успех | Ошибки |
|---|---|---|---|---|---|
| GET | `/api/health` | все | Состояние сервера и базы данных | 200 | 503 база недоступна |
| POST | `/api/auth/register` | все | Регистрация `{name, email, password}` | 201 | 400, 409 email занят, 429 |
| POST | `/api/auth/login` | все | Вход `{email, password}`, возвращает `accessToken` | 200 | 400, 401, 429 |
| GET | `/api/auth/me` | user | Текущий пользователь | 200 | 401 |
| GET | `/api/categories` | все | Список категорий | 200 | |
| GET | `/api/products` | все | Каталог. Параметры: `categoryId`, `search`, `minPrice`, `maxPrice`, `inStock`, `sort` (`newest`, `price_asc`, `price_desc`, `name`), `page`, `limit` (до 100) | 200 | 400 |
| GET | `/api/products/:id` | все | Карточка товара | 200 | 400, 404 |
| GET | `/api/products/:id/image` | все | Изображение товара | 200 | 404 |
| POST | `/api/products` | admin | Создать товар `{name, price, categoryId, description?, inStock?}` | 201 | 400, 401, 403 |
| PATCH | `/api/products/:id` | admin | Изменить поля товара | 200 | 400, 401, 403, 404 |
| DELETE | `/api/products/:id` | admin | Удалить товар | 200 | 401, 403, 404, 409 товар есть в заказах |
| POST | `/api/products/:id/image` | admin | Загрузить изображение (`multipart/form-data`, поле `image`, JPEG/PNG/WebP до 5 МБ) | 200 | 400, 401, 403, 404, 413 |
| POST | `/api/orders` | user | Создать заказ `{items: [{productId, quantity}]}` | 201 | 400, 401, 404 товара нет, 409 нет в наличии |
| GET | `/api/orders/my` | user | Мои заказы | 200 | 401 |
| GET | `/api/orders/my/:id` | user | Мой заказ | 200 | 400, 401, 404 |
| GET | `/api/orders/:id` | admin | Любой заказ | 200 | 401, 403, 404 |

Пример входа и создания заказа:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@shop.local","password":"User12345!"}'

curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"quantity":2}]}'
```

## Схема базы данных

![ER-диаграмма](docs/er-diagram.png)

Исходник диаграммы: [`docs/er-diagram.mmd`](docs/er-diagram.mmd) (Mermaid). В `order_items.price` сохраняется цена на момент заказа, поэтому изменение цены товара не меняет старые заказы. Товар, который есть в заказах, удалить нельзя (409): его помечают как «нет в наличии».

## Безопасность

- **Пароли:** хешируются argon2id, хеш никогда не попадает в ответы API (поля пользователя выбираются явно).
- **JWT:** алгоритм HS256 зафиксирован, проверяются `issuer`, `audience` и срок жизни. Секрет только из окружения.
- **Роли:** роль `admin` выдаёт только seed; в регистрации поле `role` отклоняется валидатором.
- **Helmet, CORS, rate limit:** заголовки безопасности включены; CORS открыт только для адресов из `FRONTEND_ORIGIN`; общий лимит 300 запросов за 15 минут, вход ограничен 10 неудачными попытками за 15 минут, регистрация 10 попытками в час.
- **Загрузка изображений:** разрешены JPEG, PNG и WebP до 5 МБ; тип проверяется и по заголовку, и по первым байтам файла; имя файла создаёт сервер (UUID), имя от клиента не используется.
- **SQL-инъекции:** все запросы идут через Prisma (параметризованные запросы).
- **XSS на клиенте:** все данные с сервера вставляются в страницу через экранирование.
- **Валидация:** express-validator на всех входных данных, неизвестные поля в теле запроса отклоняются.

## Клиентское приложение

Находится в `frontend/`, открывается по адресу сервера. Страницы: каталог с фильтрами, карточка товара, регистрация и вход, корзина и оформление заказа, мои заказы, профиль, админ-панель управления товарами (создание, изменение, удаление, загрузка фото).

Токен хранится в `localStorage`. При выходе он удаляется. Если сервер отвечает 401 (токен истёк или недействителен), сессия завершается, и пользователь перенаправляется на страницу входа. Корзина хранится в браузере; цены и наличие подтягиваются с сервера при открытии корзины, а цена в заказе всегда берётся на сервере.

Если открывать `frontend/index.html` через Live Server (порт 5500), клиент сам обращается к API на `http://localhost:3000`, а адрес `http://localhost:5500` должен быть указан в `FRONTEND_ORIGIN`.

## Тесты

```bash
npm test                 # все тесты
npm run test:unit        # модульные (Jest), БД не нужна
npm run test:integration # интеграционные (Jest + Supertest), нужна БД
```

- `tests/unit`: 43 теста сервисов (пароли, JWT, проверка изображений, авторизация, заказы, товары), база данных заменяется заглушкой.
- `tests/integration`: 49 тестов маршрутов через Supertest на реальной PostgreSQL. Проверяются коды 200, 201, 400, 401, 403, 404, а также 409 и 413.

Интеграционным тестам нужна база с применёнными миграциями. По умолчанию берётся `DATABASE_URL` из `.env`. Чтобы не трогать рабочую базу, создайте отдельную и укажите её в `TEST_DATABASE_URL`. Тесты создают данные с префиксами `itest-` и `ITEST` и удаляют только их.

## Непрерывная интеграция

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) при каждом `push` и pull request поднимает PostgreSQL, устанавливает зависимости (`npm ci`), генерирует Prisma Client, применяет миграции и запускает тесты.

## Развёртывание

Подробная инструкция, схема и контрольный список обновления: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

- **Render:** [`render.yaml`](render.yaml) описывает сервис и PostgreSQL, миграции применяются на этапе сборки.
- **Ubuntu Server:** [`deploy/shop-api.service`](deploy/shop-api.service) (systemd), [`deploy/nginx-shop-api.conf`](deploy/nginx-shop-api.conf) (Nginx), [`deploy/update.sh`](deploy/update.sh) (обновление с откатом), [`deploy/smoke-test.sh`](deploy/smoke-test.sh) (проверка API).

![Схема развёртывания](docs/deployment-scheme.png)

## Полезные команды

| Команда | Что делает |
|---|---|
| `npm run migrate:dev` | Создать и применить новую миграцию после изменения схемы (разработка) |
| `npm run migrate:deploy` | Применить готовые миграции (CI, Render, сервер) |
| `npm run seed` | Заполнить базу тестовыми данными (повторный запуск безопасен) |
| `npx prisma studio` | Просмотр базы в браузере |
