import { apiFetch } from "../api.js";
import { addToCart } from "../cart.js";
import { esc, formatPrice, productImage, showError, toast } from "../common.js";

export async function renderProduct(app, id) {
  app.innerHTML = `<p class="muted">Загрузка…</p>`;

  try {
    const product = await apiFetch(`/products/${id}`, { auth: false });

    app.innerHTML = `
      <p><a href="#/">← Назад в каталог</a></p>
      <article class="product-details card">
        ${productImage(product, "product-image large")}
        <div class="card-body">
          <span class="muted small">${esc(product.category.name)}</span>
          <h1>${esc(product.name)}</h1>
          <p class="description">${esc(product.description ?? "Описание отсутствует.")}</p>
          <p class="price-large">${formatPrice(product.price)}</p>
          ${
            product.inStock
              ? `<form id="add-form" class="inline-form">
                   <label>Количество
                     <input name="quantity" type="number" min="1" max="100" value="1">
                   </label>
                   <button class="btn" type="submit">Добавить в корзину</button>
                 </form>`
              : '<p class="badge badge-off">Нет в наличии</p>'
          }
        </div>
      </article>`;

    app.querySelector("#add-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const quantity = Number(new FormData(event.target).get("quantity")) || 1;
      addToCart(product, quantity);
      toast("Товар добавлен в корзину", "success");
    });
  } catch (error) {
    showError(app, error.status === 404 ? new Error("Товар не найден") : error);
  }
}
