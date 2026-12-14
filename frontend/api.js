import { API_URL } from "./config.js";
import { getAccessToken, setGuest } from "./authState.js";

export class APIError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Вызывается из app.js: показать сообщение и обновить меню после автоматического выхода
let onSessionExpired = () => {};
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

// body — объект (JSON) или FormData (загрузка файла). auth: false — не отправлять токен (вход, регистрация)
export async function apiFetch(path, { method = "GET", body, auth = true } = {}) {
  const token = auth ? getAccessToken() : null;
  const isForm = body instanceof FormData;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = await response.json().catch(() => null);

  // 401 на запрос с токеном = сессия истекла: завершаем её и отправляем на вход
  if (response.status === 401 && token) {
    setGuest();
    onSessionExpired();
    location.hash = "#/login";
    throw new APIError("Сессия истекла. Войдите снова.", 401);
  }

  if (!response.ok) {
    throw new APIError(
      data?.error ?? `Ошибка сервера (HTTP ${response.status})`,
      response.status,
      data?.details,
    );
  }

  return data;
}
