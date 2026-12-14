import { apiFetch } from "../api.js";
import { esc, formatDate, formatPrice, showError, statusLabels } from "../common.js";

function orderCard(order) {
  return `
    <article class="card card-body order">
      <header class="order-header">
        <h3>Заказ №${order.id}</h3>
        <span class="badge">${esc(statusLabels[order.status] ?? order.status)}</span>
        <span class="muted">${formatDate(order.createdAt)}</span>
      </header>
      <ul class="order-items">
        ${order.items
          .map(
            (item) => `
          <li>
            <a href="#/product/${item.productId}">${esc(item.name)}</a>
            <span class="muted">${item.quantity} × ${formatPrice(item.price)}</span>
            <strong>${formatPrice(item.subtotal)}</strong>
          </li>`,
          )
          .join("")}
      </ul>
      <p class="price-large">Итого: ${formatPrice(order.total)}</p>
    </article>`;
}

export async function renderOrders(app) {
  app.innerHTML = `<h1>Мои заказы</h1><p class="muted">Загрузка…</p>`;

  try {
    const orders = await apiFetch("/orders/my");
    app.innerHTML = `
      <h1>Мои заказы</h1>
      ${
        orders.length
          ? `<div class="stack">${orders.map(orderCard).join("")}</div>`
          : '<p class="alert">Заказов пока нет. <a href="#/">Перейти в каталог</a></p>'
      }`;
  } catch (error) {
    if (error.status !== 401) showError(app, error);
  }
}
