const CART_KEY = "shop.cart";
const MAX_QUANTITY = 100;

function load() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) ?? [];
  } catch {
    return [];
  }
}

let items = load();

function save() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // корзина останется в памяти до перезагрузки
  }
  window.dispatchEvent(new Event("cart:changed"));
}

export const getCartItems = () => items;
export const getCartCount = () => items.reduce((sum, item) => sum + item.quantity, 0);
export const getCartTotal = () =>
  items.reduce((sum, item) => sum + item.price * item.quantity, 0);

export function addToCart(product, quantity = 1) {
  const existing = items.find((item) => item.productId === product.id);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY);
  } else {
    items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      inStock: product.inStock,
      quantity: Math.min(quantity, MAX_QUANTITY),
    });
  }
  save();
}

export function setQuantity(productId, quantity) {
  const item = items.find((entry) => entry.productId === productId);
  if (!item) return;
  item.quantity = Math.min(Math.max(1, Math.trunc(quantity) || 1), MAX_QUANTITY);
  save();
}

export function removeFromCart(productId) {
  items = items.filter((item) => item.productId !== productId);
  save();
}

export function clearCart() {
  items = [];
  save();
}

// Обновляет цены и наличие по данным сервера, удаляет товары, которых больше нет
export function syncCartItems(freshProducts) {
  items = items
    .filter((item) => freshProducts.has(item.productId))
    .map((item) => {
      const fresh = freshProducts.get(item.productId);
      return { ...item, name: fresh.name, price: fresh.price, inStock: fresh.inStock };
    });
  save();
}
