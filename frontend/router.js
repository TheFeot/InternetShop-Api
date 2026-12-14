import { isAdmin, isAuthenticated, getCurrentUser } from "./authState.js";
import { renderAdmin } from "./pages/admin.js";
import { renderLogin, renderProfile, renderRegister, rememberReturnTo } from "./pages/auth.js";
import { renderCart } from "./pages/cart.js";
import { renderCatalog } from "./pages/catalog.js";
import { renderOrders } from "./pages/orders.js";
import { renderProduct } from "./pages/product.js";

function renderMessage(app, title, text) {
  app.innerHTML = `<section class="narrow card card-body"><h1>${title}</h1><p>${text}</p><p><a href="#/">На главную</a></p></section>`;
}

// access: "public" | "guest" (только для не вошедших) | "user" | "admin"
const routes = [
  { pattern: /^\/?$/, access: "public", render: (app) => renderCatalog(app) },
  { pattern: /^\/product\/(\d+)$/, access: "public", render: (app, id) => renderProduct(app, id) },
  { pattern: /^\/cart$/, access: "public", render: (app) => renderCart(app) },
  { pattern: /^\/login$/, access: "guest", render: (app) => renderLogin(app) },
  { pattern: /^\/register$/, access: "guest", render: (app) => renderRegister(app) },
  { pattern: /^\/profile$/, access: "user", render: (app) => renderProfile(app, getCurrentUser()) },
  { pattern: /^\/orders$/, access: "user", render: (app) => renderOrders(app) },
  { pattern: /^\/admin$/, access: "admin", render: (app) => renderAdmin(app) },
];

export function currentPath() {
  return (location.hash.slice(1).split("?")[0] || "/");
}

export async function renderRoute() {
  const app = document.querySelector("#app");
  const path = currentPath();

  for (const { pattern, access, render } of routes) {
    const match = path.match(pattern);
    if (!match) continue;

    if (access === "guest" && isAuthenticated()) {
      location.hash = "#/";
      return;
    }
    if ((access === "user" || access === "admin") && !isAuthenticated()) {
      rememberReturnTo(location.hash);
      location.hash = "#/login";
      return;
    }
    if (access === "admin" && !isAdmin()) {
      renderMessage(app, "403", "Недостаточно прав для просмотра этой страницы.");
      return;
    }

    window.scrollTo(0, 0);
    await render(app, ...match.slice(1));
    return;
  }

  renderMessage(app, "404", "Страница не найдена.");
}
