const TOKEN_KEY = "shop.accessToken";

// localStorage может быть недоступен (приватный режим), тогда токен живёт до перезагрузки
function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ничего: состояние остаётся в памяти
  }
}

const state = { user: null, accessToken: readToken() };

export const getAccessToken = () => state.accessToken;
export const getCurrentUser = () => state.user;
export const isAuthenticated = () => Boolean(state.user);
export const isAdmin = () => state.user?.role === "admin";

export function setAuthenticated(user, accessToken) {
  state.user = user;
  state.accessToken = accessToken ?? state.accessToken;
  writeToken(state.accessToken);
}

// Выход и истёкшая сессия: токен удаляется и из памяти, и из хранилища
export function setGuest() {
  state.user = null;
  state.accessToken = null;
  writeToken(null);
}
