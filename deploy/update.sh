#!/usr/bin/env bash
# Обновление приложения на Linux-сервере. Запуск: sudo -u shop ./deploy/update.sh
set -euo pipefail

APP_DIR=/opt/shop-api
BASE_URL=${BASE_URL:-http://127.0.0.1:3000}

cd "$APP_DIR"

echo "1/6 Получаем новый код"
git fetch --all --prune
PREVIOUS=$(git rev-parse HEAD)
git pull --ff-only

echo "2/6 Устанавливаем зависимости (postinstall выполнит prisma generate)"
npm ci --omit=dev

echo "3/6 Применяем миграции"
npx prisma migrate deploy

echo "4/6 Перезапускаем сервис"
sudo systemctl restart shop-api

echo "5/6 Ждём запуска"
sleep 3

echo "6/6 Smoke-тест"
if ./deploy/smoke-test.sh "$BASE_URL"; then
  echo "Обновление завершено успешно"
else
  echo "Smoke-тест не прошёл. Откат на $PREVIOUS" >&2
  git checkout "$PREVIOUS"
  npm ci --omit=dev
  sudo systemctl restart shop-api
  exit 1
fi
