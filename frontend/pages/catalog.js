import { apiFetch } from "../api.js";
import { addToCart } from "../cart.js";
import {
  esc,
  formatPrice,
  hashParams,
  productImage,
  showError,
  toast,
} from "../common.js";

const sortOptions = [
  ["newest", "Сначала новые"],
  ["price_asc", "Сначала дешёвые"],
  ["price_desc", "Сначала дорогие"],
  ["name", "По названию"],
];

function productCard(product) {
  return `
    <article class="card product-card">
      <a href="#/product/${product.id}">${productImage(product)}</a>
      <div class="card-body">
        <span class="muted small">${esc(product.category.name)}</span>
        <h3><a href="#/product/${product.id}">${esc(product.name)}</a></h3>
        <div class="price-row">
          <strong>${formatPrice(product.price)}</strong>
          ${product.inStock ? "" : '<span class="badge badge-off">Нет в наличии</span>'}
        </div>
        <button class="btn" data-add="${product.id}" ${product.inStock ? "" : "disabled"}>В корзину</button>
      </div>
    </article>`;
}

function pagination(result) {
  if (result.pages <= 1) return "";
  const link = (page, label, disabled) => {
    const params = hashParams();
    params.set("page", page);
    return disabled
      ? `<span class="btn btn-ghost disabled">${label}</span>`
      : `<a class="btn btn-ghost" href="#/?${params}">${label}</a>`;
  };
  return `
    <nav class="pagination" aria-label="Страницы">
      ${link(result.page - 1, "← Назад", result.page <= 1)}
      <span class="muted">Страница ${result.page} из ${result.pages}</span>
      ${link(result.page + 1, "Вперёд →", result.page >= result.pages)}
    </nav>`;
}

export async function renderCatalog(app) {
  const params = hashParams();
  app.innerHTML = `<p class="muted">Загрузка…</p>`;

  try {
    const query = new URLSearchParams(params);
    query.set("limit", "12");
    const [categories, result] = await Promise.all([
      apiFetch("/categories", { auth: false }),
      apiFetch(`/products?${query}`, { auth: false }),
    ]);

    app.innerHTML = `
      <h1>Каталог</h1>
      <form id="filters" class="filters card">
        <label>Поиск
          <input name="search" type="search" placeholder="Название товара" value="${esc(params.get("search") ?? "")}">
        </label>
        <label>Категория
          <select name="categoryId">
            <option value="">Все категории</option>
            ${categories
              .map(
                (c) => `<option value="${c.id}" ${params.get("categoryId") === String(c.id) ? "selected" : ""}>${esc(c.name)}</option>`,
              )
              .join("")}
          </select>
        </label>
        <label>Цена от
          <input name="minPrice" type="number" min="0" step="1" value="${esc(params.get("minPrice") ?? "")}">
        </label>
        <label>Цена до
          <input name="maxPrice" type="number" min="0" step="1" value="${esc(params.get("maxPrice") ?? "")}">
        </label>
        <label>Сортировка
          <select name="sort">
            ${sortOptions
              .map(([value, label]) => `<option value="${value}" ${params.get("sort") === value ? "selected" : ""}>${label}</option>`)
              .join("")}
          </select>
        </label>
        <label class="checkbox">
          <input name="inStock" type="checkbox" value="true" ${params.get("inStock") === "true" ? "checked" : ""}>
          Только в наличии
        </label>
        <div class="filter-actions">
          <button class="btn" type="submit">Применить</button>
          <a class="btn btn-ghost" href="#/">Сбросить</a>
        </div>
      </form>

      <p class="muted">Найдено товаров: ${result.total}</p>
      ${
        result.items.length
          ? `<div class="grid">${result.items.map(productCard).join("")}</div>${pagination(result)}`
          : '<p class="alert">По вашему запросу ничего не найдено.</p>'
      }`;

    app.querySelector("#filters").addEventListener("submit", (event) => {
      event.preventDefault();
      const next = new URLSearchParams();
      for (const [key, value] of new FormData(event.target)) {
        if (value !== "") next.set(key, value);
      }
      location.hash = `#/?${next}`;
    });

    const productsById = new Map(result.items.map((p) => [p.id, p]));
    app.querySelectorAll("[data-add]").forEach((button) =>
      button.addEventListener("click", () => {
        addToCart(productsById.get(Number(button.dataset.add)));
        toast("Товар добавлен в корзину", "success");
      }),
    );
  } catch (error) {
    showError(app, error);
  }
}
