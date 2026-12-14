import { apiFetch } from "../api.js";
import { esc, formatPrice, productImage, showError, toast } from "../common.js";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

let categories = [];

function validateImage(file) {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return "Допустимы только JPEG, PNG и WebP";
  if (file.size > MAX_IMAGE_SIZE) return "Размер изображения не должен превышать 5 МБ";
  return null;
}

function productForm(product) {
  return `
    <form id="product-form" class="card card-body stack" novalidate>
      <h2>${product ? `Редактирование товара №${product.id}` : "Новый товар"}</h2>
      <label>Название
        <input name="name" required minlength="2" maxlength="150" value="${esc(product?.name)}">
      </label>
      <div class="two-columns">
        <label>Цена (₸)
          <input name="price" type="number" min="1" step="1" required value="${esc(product?.price)}">
        </label>
        <label>Категория
          <select name="categoryId" required>
            ${categories
              .map((c) => `<option value="${c.id}" ${product?.categoryId === c.id ? "selected" : ""}>${esc(c.name)}</option>`)
              .join("")}
          </select>
        </label>
      </div>
      <label>Описание
        <textarea name="description" rows="3" maxlength="2000">${esc(product?.description)}</textarea>
      </label>
      <label class="checkbox">
        <input name="inStock" type="checkbox" ${product?.inStock === false ? "" : "checked"}> В наличии
      </label>
      <label>Изображение (JPEG, PNG или WebP до 5 МБ)
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp">
      </label>
      <p id="form-error" class="alert alert-error" hidden></p>
      <div class="filter-actions">
        <button class="btn" type="submit">${product ? "Сохранить" : "Создать"}</button>
        ${product ? '<a class="btn btn-ghost" href="#/admin">Отмена</a>' : ""}
      </div>
    </form>`;
}

async function saveProduct(form, product) {
  const data = new FormData(form);
  const file = data.get("image");
  const hasFile = file instanceof File && file.size > 0;

  const imageError = hasFile ? validateImage(file) : null;
  if (imageError) throw new Error(imageError);

  const body = {
    name: data.get("name").trim(),
    price: Number(data.get("price")),
    categoryId: Number(data.get("categoryId")),
    description: data.get("description").trim(),
    inStock: data.get("inStock") === "on",
  };

  const saved = await apiFetch(product ? `/products/${product.id}` : "/products", {
    method: product ? "PATCH" : "POST",
    body,
  });

  if (hasFile) {
    const upload = new FormData();
    upload.append("image", file);
    await apiFetch(`/products/${saved.id}/image`, { method: "POST", body: upload });
  }
}

function productsTable(products) {
  if (products.length === 0) return '<p class="alert">Товаров пока нет.</p>';

  return `
    <div class="card table-wrap">
      <table>
        <thead><tr><th>Фото</th><th>Название</th><th>Категория</th><th>Цена</th><th>Наличие</th><th></th></tr></thead>
        <tbody>
          ${products
            .map(
              (p) => `
            <tr>
              <td>${productImage(p, "thumb")}</td>
              <td>${esc(p.name)}</td>
              <td>${esc(p.category.name)}</td>
              <td>${formatPrice(p.price)}</td>
              <td>${p.inStock ? "Да" : '<span class="badge badge-off">Нет</span>'}</td>
              <td class="actions">
                <a class="btn btn-ghost" href="#/admin?edit=${p.id}">Изменить</a>
                <button class="btn btn-danger" data-delete="${p.id}" data-name="${esc(p.name)}">Удалить</button>
              </td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;
}

export async function renderAdmin(app) {
  app.innerHTML = `<h1>Управление товарами</h1><p class="muted">Загрузка…</p>`;

  try {
    const [loadedCategories, { items }] = await Promise.all([
      apiFetch("/categories", { auth: false }),
      apiFetch("/products?limit=100&sort=newest", { auth: false }),
    ]);
    categories = loadedCategories;

    const editId = new URLSearchParams(location.hash.split("?")[1]).get("edit");
    const editing = items.find((p) => String(p.id) === editId);

    app.innerHTML = `
      <h1>Управление товарами</h1>
      ${productForm(editing)}
      <h2>Все товары (${items.length})</h2>
      ${productsTable(items)}`;

    const form = app.querySelector("#product-form");
    const errorBox = app.querySelector("#form-error");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      errorBox.hidden = true;
      const submit = form.querySelector("button[type=submit]");
      submit.disabled = true;

      try {
        await saveProduct(form, editing);
        toast(editing ? "Товар обновлён" : "Товар создан", "success");
        if (location.hash === "#/admin") await renderAdmin(app);
        else location.hash = "#/admin";
      } catch (error) {
        if (error.status === 401) return;
        errorBox.textContent = error.details?.map((d) => d.msg).join("; ") || error.message;
        errorBox.hidden = false;
        submit.disabled = false;
      }
    });

    app.querySelectorAll("[data-delete]").forEach((button) =>
      button.addEventListener("click", async () => {
        if (!confirm(`Удалить товар «${button.dataset.name}»?`)) return;
        try {
          await apiFetch(`/products/${button.dataset.delete}`, { method: "DELETE" });
          toast("Товар удалён", "success");
          await renderAdmin(app);
        } catch (error) {
          if (error.status !== 401) toast(error.message, "error");
        }
      }),
    );
  } catch (error) {
    showError(app, error);
  }
}
