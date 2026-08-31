function money(value, currency) {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

const TILTS = ["tilt-a", "tilt-b", "tilt-c", "tilt-d"];

function productPin(product, index) {
  const img = product.images?.[0]?.transformedUrl || product.images?.[0]?.url || "";
  const price = product.variants[0]?.unitPrice;
  const tilt = TILTS[index % TILTS.length];
  return `
    <a class="pin-card rip ${tilt}" href="/shop/p/${product.slug}/index.html">
      <div class="tape" style="${index % 2 === 0 ? "left:auto; right:16px; transform:rotate(12deg);" : ""}"></div>
      <div class="pin-photo rip rip--photo"><img src="${img}" alt="${product.name}" loading="lazy"></div>
      <h3>${product.name}</h3>
      ${price ? `<span class="price-tag">${money(price.value, price.currency)}</span>` : ""}
    </a>`;
}

async function renderMoodboard() {
  const el = document.getElementById("moodboard");
  if (!el) return;
  try {
    const products = await fetch("/shop/data/products.json").then((r) => r.json());
    if (!products.length) {
      el.innerHTML = "";
      return;
    }
    const picks = [...products].sort(() => Math.random() - 0.5).slice(0, 6);
    el.innerHTML = picks.map(productPin).join("");
  } catch (err) {
    console.error("Moodboard konnte nicht geladen werden", err);
  }
}

renderMoodboard();
