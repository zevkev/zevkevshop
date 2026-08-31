import { FourthwallAPI } from "./fourthwall-api.js";
import { CURRENCY, SHOP_DOMAIN } from "./config.js";

const STORAGE_KEY = "zk_cart_id";

function formatPrice(value, currency = CURRENCY) {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function getStoredCartId() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredCartId(id) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* localStorage unavailable (private mode etc.) - cart just won't persist across reloads */
  }
}

let currentCart = null;
let toastTimer = null;

function showToast(message) {
  let el = document.getElementById("zk-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "zk-toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
}

function itemSubtotal(item) {
  return (item.variant.unitPrice?.value || 0) * item.quantity;
}

function renderDrawer(cart) {
  const itemsEl = document.getElementById("cart-items");
  const footerEl = document.getElementById("cart-footer");
  const subtotalEl = document.getElementById("cart-subtotal");
  const checkoutLink = document.getElementById("cart-checkout");
  if (!itemsEl) return;

  const items = cart?.items || [];

  if (items.length === 0) {
    itemsEl.innerHTML = `<p class="cart-empty">Dein Warenkorb ist noch leer.<br>Zeit, ein bisschen zu stöbern &#128064;</p>`;
    if (footerEl) footerEl.style.display = "none";
    return;
  }

  itemsEl.innerHTML = items
    .map((item) => {
      const v = item.variant;
      const img = v.images?.[0]?.url || v.product?.images?.[0]?.url || "";
      const name = v.product?.name || v.name || "Produkt";
      const attrs = v.attributes?.description || "";
      return `
      <div class="cart-item" data-variant-id="${v.id}">
        ${img ? `<img src="${img}" alt="${name}">` : ""}
        <div class="cart-item-info">
          <div class="name">${name}</div>
          <div class="attrs">${attrs}${attrs ? " · " : ""}Menge: ${item.quantity}</div>
          <div class="attrs">${formatPrice(itemSubtotal(item), v.unitPrice?.currency)}</div>
        </div>
        <button class="cart-item-remove" data-remove="${v.id}">Entfernen</button>
      </div>`;
    })
    .join("");

  const subtotal = items.reduce((sum, item) => sum + itemSubtotal(item), 0);
  const currency = items[0]?.variant.unitPrice?.currency || CURRENCY;
  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal, currency);
  if (footerEl) footerEl.style.display = "block";
  if (checkoutLink) checkoutLink.href = buildCheckoutUrl(cart.id, currency);

  itemsEl.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => removeItem(btn.dataset.remove));
  });
}

function updateBadge(cart) {
  const badge = document.getElementById("cart-badge");
  if (!badge) return;
  const count = (cart?.items || []).reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = String(count);
  badge.classList.toggle("is-visible", count > 0);
}

function buildCheckoutUrl(cartId, currency) {
  return `https://${SHOP_DOMAIN}/cart/checkout?cartId=${encodeURIComponent(cartId)}&currency=${encodeURIComponent(currency || CURRENCY)}`;
}

function applyCart(cart) {
  currentCart = cart;
  updateBadge(cart);
  renderDrawer(cart);
}

async function init() {
  const cartId = getStoredCartId();
  if (!cartId) {
    applyCart(null);
    return;
  }
  try {
    const cart = await FourthwallAPI.getCart(cartId);
    applyCart(cart);
  } catch {
    setStoredCartId(null);
    applyCart(null);
  }
}

async function addItem(variantId, quantity = 1) {
  const cartId = getStoredCartId();
  let cart;
  if (!cartId) {
    cart = await FourthwallAPI.createCart([{ variantId, quantity }]);
  } else {
    try {
      cart = await FourthwallAPI.addToCart(cartId, [{ variantId, quantity }]);
    } catch {
      cart = await FourthwallAPI.createCart([{ variantId, quantity }]);
    }
  }
  setStoredCartId(cart.id);
  applyCart(cart);
  showToast("Zum Warenkorb hinzugefügt");
  return cart;
}

async function changeQuantity(variantId, quantity) {
  const cartId = getStoredCartId();
  if (!cartId) return;
  const cart = await FourthwallAPI.changeCartQuantity(cartId, [{ variantId, quantity }]);
  applyCart(cart);
}

async function removeItem(variantId) {
  await changeQuantity(variantId, 0);
}

function openDrawer() {
  document.getElementById("cart-drawer")?.classList.add("is-open");
  document.getElementById("cart-backdrop")?.classList.add("is-open");
  document.getElementById("cart-drawer")?.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeDrawer() {
  document.getElementById("cart-drawer")?.classList.remove("is-open");
  document.getElementById("cart-backdrop")?.classList.remove("is-open");
  document.getElementById("cart-drawer")?.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

export const Cart = {
  init,
  addItem,
  changeQuantity,
  removeItem,
  openDrawer,
  closeDrawer,
  showToast,
  formatPrice,
  get current() {
    return currentCart;
  },
};
