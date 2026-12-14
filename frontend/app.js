import { apiFetch, setSessionExpiredHandler } from "./api.js";
import {
  getAccessToken,
  getCurrentUser,
  isAdmin,
  isAuthenticated,
  setAuthenticated,
  setGuest,
} from "./authState.js";
import { getCartCount } from "./cart.js";
import { esc, toast } from "./common.js";
import { currentPath, renderRoute } from "./router.js";

function renderNavigation() {
  const link = (href, label) =>
    `<a href="#${href}" ${currentPath() === href ? 'aria-current="page"' : ""}>${label}</a>`;
  const cartCount = getCartCount();

  const items = [
    link("/", "Каталог"),
    `${link("/cart", "Корзина")}${cartCount ? `<span class="badge cart-badge">${cartCount}</span>` : ""}`,
  ];

  if (isAuthenticated()) {
    items.push(link("/orders", "Мои заказы"), link("/profile", "Профиль"));
    if (isAdmin()) items.push(link("/admin", "Админ-панель"));
    items.push(`<button id="logout-button" class="btn btn-ghost" type="button">Выйти (${esc(getCurrentUser().name)})</button>`);
  } else {
    items.push(link("/login", "Войти"), link("/register", "Регистрация"));
  }

  document.querySelector("#navigation").innerHTML = items.join("");
  document.querySelector("#logout-button")?.addEventListener("click", logout);
}

function logout() {
  setGuest();
  toast("Вы вышли из аккаунта", "info");
  location.hash = "#/";
  renderNavigation();
}

// Если токен сохранён с прошлого визита, восстанавливаем пользователя
async function restoreSession() {
  if (!getAccessToken()) return;
  try {
    const { user } = await apiFetch("/auth/me");
    setAuthenticated(user);
  } catch {
    setGuest();
  }
}

setSessionExpiredHandler(() => {
  toast("Сессия истекла. Войдите снова.", "error");
  renderNavigation();
});

async function refresh() {
  renderNavigation();
  await renderRoute();
}

window.addEventListener("hashchange", refresh);
window.addEventListener("cart:changed", renderNavigation);

await restoreSession();
await refresh();
