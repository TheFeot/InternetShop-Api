// Все данные с сервера вставляются в HTML только через esc(): защита от XSS
export function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );
}

const priceFormat = new Intl.NumberFormat("ru-RU");
export const formatPrice = (value) => `${priceFormat.format(value)} ₸`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });

export const statusLabels = {
  new: "Новый",
  paid: "Оплачен",
  shipped: "Отправлен",
  done: "Выполнен",
  cancelled: "Отменён",
};

export function toast(message, type = "info") {
  const container = document.querySelector("#toasts");
  const node = document.createElement("div");
  node.className = `toast toast-${type}`;
  node.textContent = message;
  container.append(node);
  setTimeout(() => node.remove(), 4000);
}

export function productImage(product, className = "product-image") {
  return product.imageUrl
    ? `<img class="${className}" src="${esc(product.imageUrl)}" alt="${esc(product.name)}" loading="lazy">`
    : `<div class="${className} image-placeholder" aria-hidden="true">Нет фото</div>`;
}

export function showError(container, error) {
  container.innerHTML = `<p class="alert alert-error">${esc(error.message)}</p>`;
}

export function hashParams() {
  const query = location.hash.split("?")[1] ?? "";
  return new URLSearchParams(query);
}
