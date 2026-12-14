import { apiFetch } from "../api.js";
import { setAuthenticated } from "../authState.js";
import { esc, toast } from "../common.js";

let returnTo = "#/";

// Куда вернуть пользователя после входа (например, в корзину)
export function rememberReturnTo(hash) {
  returnTo = hash;
}

function authForm({ title, fields, submitLabel, footer }) {
  return `
    <section class="narrow card card-body">
      <h1>${title}</h1>
      <form id="auth-form" class="stack" novalidate>
        ${fields}
        <p id="form-error" class="alert alert-error" hidden></p>
        <button class="btn" type="submit">${submitLabel}</button>
      </form>
      <p class="muted">${footer}</p>
    </section>`;
}

function bindForm(app, onSubmit) {
  const form = app.querySelector("#auth-form");
  const errorBox = app.querySelector("#form-error");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true;

    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
    } catch (error) {
      const details = error.details?.map((d) => d.msg).join("; ");
      errorBox.textContent = details || error.message;
      errorBox.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });
}

async function loginRequest(email, password) {
  const data = await apiFetch("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  setAuthenticated(data.user, data.accessToken);
  toast(`Здравствуйте, ${data.user.name}!`, "success");
  const target = returnTo;
  returnTo = "#/";
  location.hash = target;
}

export function renderLogin(app) {
  app.innerHTML = authForm({
    title: "Вход",
    fields: `
      <label>Email <input name="email" type="email" required autocomplete="username"></label>
      <label>Пароль <input name="password" type="password" required autocomplete="current-password"></label>`,
    submitLabel: "Войти",
    footer: 'Нет аккаунта? <a href="#/register">Зарегистрируйтесь</a>',
  });
  bindForm(app, ({ email, password }) => loginRequest(email, password));
}

export function renderRegister(app) {
  app.innerHTML = authForm({
    title: "Регистрация",
    fields: `
      <label>Имя <input name="name" required minlength="2" maxlength="100" autocomplete="name"></label>
      <label>Email <input name="email" type="email" required autocomplete="username"></label>
      <label>Пароль (не короче 8 символов)
        <input name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password">
      </label>`,
    submitLabel: "Создать аккаунт",
    footer: 'Уже есть аккаунт? <a href="#/login">Войти</a>',
  });

  bindForm(app, async ({ name, email, password }) => {
    await apiFetch("/auth/register", {
      method: "POST",
      body: { name, email, password },
      auth: false,
    });
    await loginRequest(email, password);
  });
}

export function renderProfile(app, user) {
  app.innerHTML = `
    <section class="narrow card card-body">
      <h1>Профиль</h1>
      <dl class="details">
        <dt>Имя</dt><dd>${esc(user.name)}</dd>
        <dt>Email</dt><dd>${esc(user.email)}</dd>
        <dt>Роль</dt><dd>${user.role === "admin" ? "Администратор" : "Покупатель"}</dd>
      </dl>
    </section>`;
}
