import { STOREFRONT_TOKEN, CURRENCY } from "./config.js";

const BASE_URL = "https://storefront-api.fourthwall.com/v1";

async function request(path, { method = "GET", body } = {}) {
  const url = new URL(BASE_URL + path);
  url.searchParams.set("storefront_token", STOREFRONT_TOKEN);
  if (!url.searchParams.has("currency")) url.searchParams.set("currency", CURRENCY);

  const res = await fetch(url.toString(), {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Fourthwall API ${method} ${path} failed: ${res.status} ${text}`);
  }
  return res.json();
}

export const FourthwallAPI = {
  listCollections: () => request("/collections"),
  getCollectionProducts: (slug) => request(`/collections/${encodeURIComponent(slug)}/products`),
  getProduct: (slug) => request(`/products/${encodeURIComponent(slug)}`),
  createCart: (items) => request("/carts", { method: "POST", body: { items } }),
  getCart: (cartId) => request(`/carts/${encodeURIComponent(cartId)}`),
  addToCart: (cartId, items) => request(`/carts/${encodeURIComponent(cartId)}/add`, { method: "POST", body: { items } }),
  removeFromCart: (cartId, items) => request(`/carts/${encodeURIComponent(cartId)}/remove`, { method: "POST", body: { items } }),
  changeCartQuantity: (cartId, items) => request(`/carts/${encodeURIComponent(cartId)}/change`, { method: "POST", body: { items } }),
};
