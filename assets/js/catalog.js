const TILTS = ["tilt-a", "tilt-b", "tilt-c", "tilt-d"];

function money(value, currency) {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function priceInfo(product) {
  const prices = product.variants.map((v) => v.unitPrice.value);
  const currency = product.variants[0]?.unitPrice.currency || "EUR";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const minVariant = product.variants.find((v) => v.unitPrice.value === min);
  const compareAt =
    minVariant?.compareAtPrice && minVariant.compareAtPrice.value > minVariant.unitPrice.value
      ? minVariant.compareAtPrice.value
      : null;
  const hasSale = product.variants.some((v) => v.compareAtPrice && v.compareAtPrice.value > v.unitPrice.value);
  const soldOut =
    product.state?.type === "SOLD_OUT" ||
    product.variants.every((v) => v.stock?.type === "LIMITED" && v.stock.inStock <= 0);
  return { min, max, currency, hasSale, soldOut, isRange: min !== max, compareAt };
}

function productCard(product, index) {
  const img = product.images?.[0]?.transformedUrl || product.images?.[0]?.url || "";
  const { min, currency, hasSale, soldOut, isRange, compareAt } = priceInfo(product);
  const tilt = TILTS[index % TILTS.length];
  const collections = (product.collections || []).join(",");

  return `
  <a class="product-card rip ${tilt}" href="/shop/p/${product.slug}/index.html" data-collections="${collections}" style="animation-delay:${(index % 8) * 0.05}s">
    <div class="product-photo-frame rip rip--photo">
      ${soldOut ? '<span class="badge-soldout">Ausverkauft</span>' : hasSale ? '<span class="badge-sale">Sale</span>' : ""}
      ${img ? `<img src="${img}" alt="${product.name}" loading="lazy">` : ""}
    </div>
    <h3>${product.name}</h3>
    <div class="price-row">
      <span class="price-tag">${isRange ? "ab " : ""}${money(min, currency)}</span>
      ${compareAt ? `<span class="price-compare">${money(compareAt, currency)}</span>` : ""}
    </div>
  </a>`;
}

function renderGrid(products) {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  if (products.length === 0) {
    grid.innerHTML = `<div class="empty-state"><h2>Keine Produkte gefunden</h2><p>Schau bald wieder vorbei!</p></div>`;
    return;
  }
  grid.innerHTML = products.map(productCard).join("");
}

function renderFilters(collections, products, onFilter) {
  const bar = document.getElementById("filter-bar");
  if (!bar) return;
  const pills = [{ slug: "all", name: "Alle" }, ...collections];
  bar.innerHTML = pills
    .map(
      (c, i) =>
        `<button class="filter-pill rip ${i === 0 ? "is-active" : ""}" data-slug="${c.slug}">${c.name}</button>`
    )
    .join("");

  bar.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;
    bar.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    const slug = btn.dataset.slug;
    const filtered = slug === "all" ? products : products.filter((p) => (p.collections || []).includes(slug));
    onFilter(filtered);
  });
}

async function initCatalog() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 8 })
    .map(() => `<div class="skeleton-card"></div>`)
    .join("");

  try {
    const [products, collections] = await Promise.all([
      fetch(`/shop/data/products.json`).then((r) => r.json()),
      fetch(`/shop/data/collections.json`).then((r) => r.json()),
    ]);

    renderFilters(collections, products, renderGrid);
    renderGrid(products);
  } catch (err) {
    grid.innerHTML = `<div class="error-state"><h2>Katalog konnte nicht geladen werden</h2><p>Bitte lade die Seite neu.</p></div>`;
    console.error(err);
  }
}

initCatalog();
