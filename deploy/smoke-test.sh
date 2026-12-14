#!/usr/bin/env bash
# Быстрая проверка API после развёртывания. Запуск: ./deploy/smoke-test.sh https://shop.example.com
set -u

BASE_URL=${1:-http://127.0.0.1:3000}
failed=0

check() {
  local name=$1 expected=$2 actual=$3
  if [ "$actual" = "$expected" ]; then
    echo "OK    $name ($actual)"
  else
    echo "FAIL  $name: ожидали $expected, получили $actual"
    failed=1
  fi
}

status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

check "GET /api/health"                200 "$(status "$BASE_URL/api/health")"
check "GET /api/products"              200 "$(status "$BASE_URL/api/products")"
check "GET /api/categories"            200 "$(status "$BASE_URL/api/categories")"
check "GET /api/products/99999999"     404 "$(status "$BASE_URL/api/products/99999999")"
check "GET /api/orders/my без токена"  401 "$(status "$BASE_URL/api/orders/my")"
check "POST /api/products без токена"  401 "$(status -X POST -H 'Content-Type: application/json' -d '{}' "$BASE_URL/api/products")"
check "GET / (клиентское приложение)"  200 "$(status "$BASE_URL/")"

exit $failed
