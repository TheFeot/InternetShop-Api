import { apiFetch } from "../api.js";
import {
  clearCart,
  getCartItems,
  getCartTotal,
  removeFromCart,
  setQuantity,
  syncCartItems,
} from "../cart.js";
import { isAuthenticated } from "../authState.js";
import { esc, formatPrice, toast } from "../common.js";
import { rememberReturnTo } from "./auth.js";

// Подтягиваем актуальные цены и наличие: цена в заказе берётся на сервере
async function refreshFromServer() {
  const results = await Promise.allSettled(
    getCartItems().map((item) => apiFetch(`/products/${item.productId}`, { auth: false })),
  );
  const fresh = new Map();
  for (const result of results) {
    if (result.status === "fulfilled") fresh.set(result.value.id, result.value);
  }
  // Удаляем только то, что сервер точно не нашёл; при сетевой ошибке корзину не трогаем
  const allAnswered = results.every(
    (r) => r.status === "fulfilled" || r.reason?.status === 404,
  );
  if (allAnswered) syncCartItems(fresh);
}

function draw(app) {
  const items = getCartItems();

  if (items.length === 0) {
    app.innerHTML = `
      <h1>Корзина</h1>
      <p class="alert">Корзина пуста. <a href="#/">Перейти в каталог</a></p>`;
    return;
  }

  const hasUnavailable = items.some((item) => !item.inStock);

  app.innerHTML = `
    <h1>Корзина</h1>
    <div class="card table-wrap">
      <table>
        <thead><tr><th>Товар</th><th>Цена</th><th>Количество</th><th>Сумма</th><th></th></tr></thead>
        <tbody>
          ${items
            .map(
              (item) => `
            <tr>
              <td><a href="#/product/${item.productId}">${esc(item.name)}</a>
                ${item.inStock ? "" : '<span class="badge badge-off">Нет в наличии</span>'}</td>
              <td>${formatPrice(item.price)}</td>
              <td><input class="qty" type="number" min="1" max="100" value="${item.quantity}" data-qty="${item.productId}" aria-label="Количество"></td>
              <td>${formatPrice(item.price * item.quantity)}</td>
              <td><button class="btn btn-ghost" data-remove="${item.productId}">Удалить</button></td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>
    <div class="cart-footer">
      <p class="price-large">Итого: ${formatPrice(getCartTotal())}</p>
      ${hasUnavailable ? '<p class="alert alert-error">Удалите товары, которых нет в наличии, чтобы оформить заказ.</p>' : ""}
      <p id="cart-error" class="alert alert-error" hidden></p>
      <button id="checkout" class="btn" ${hasUnavailable ? "disabled" : ""}>Оформить заказ</button>
    </div>`;

  app.querySelectorAll("[data-qty]").forEach((input) =>
    input.addEventListener("change", () => {
      setQuantity(Number(input.dataset.qty), Number(input.value));
      draw(app);
    }),
  );
  app.querySelectorAll("[data-remove]").forEach((button) =>
    button.addEventListener("click", () => {
      removeFromCart(Number(button.dataset.remove));
      draw(app);
    }),
  );

  app.querySelector("#checkout").addEventListener("click", () => checkout(app));
}

async function checkout(app) {
  if (!isAuthenticated()) {
    rememberReturnTo("#/cart");
    toast("Войдите, чтобы оформить заказ", "info");
    location.hash = "#/login";
    return;
  }

  const button = app.querySelector("#checkout");
  const errorBox = app.querySelector("#cart-error");
  button.disabled = true;
  errorBox.hidden = true;

  try {
    await apiFetch("/orders", {
      method: "POST",
      body: {
        items: getCartItems().map(({ productId, quantity }) => ({ productId, quantity })),
      },
    });
    clearCart();
    toast("Заказ оформлен", "success");
    location.hash = "#/orders";
  } catch (error) {
    // 401 уже обработан в apiFetch (редирект на вход)
    if (error.status !== 401) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      button.disabled = false;
    }
  }
}

export async function renderCart(app) {
  draw(app);
  if (getCartItems().length > 0) {
    await refreshFromServer();
    // Пользователь мог уйти на другую страницу, пока шёл запрос
    if (location.hash === "#/cart") draw(app);
  }
}
