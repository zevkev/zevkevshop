import { Cart } from "./cart.js";

function money(value, currency) {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function uniqueBy(list, fn) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const key = fn(item);
    if (key !== undefined && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

function initProductPage() {
  const dataEl = document.getElementById("product-data");
  if (!dataEl) return;
  const product = JSON.parse(dataEl.textContent);

  const hasColor = product.variants.some((v) => v.attributes?.color);
  const hasSize = product.variants.some((v) => v.attributes?.size);
  const colors = hasColor ? uniqueBy(product.variants.map((v) => v.attributes.color), (c) => c.name) : [];
  const sizes = hasSize ? uniqueBy(product.variants.map((v) => v.attributes.size), (s) => s.name) : [];

  let selectedColor = colors[0]?.name;
  let selectedSize = sizes[0]?.name;
  let qty = 1;

  function findVariant(colorName, sizeName) {
    return product.variants.find(
      (v) => (!hasColor || v.attributes.color?.name === colorName) && (!hasSize || v.attributes.size?.name === sizeName)
    );
  }

  function isAvailable(colorName, sizeName) {
    const v = findVariant(colorName, sizeName);
    if (!v) return false;
    return !(v.stock?.type === "LIMITED" && v.stock.inStock <= 0);
  }

  function setGallery(images) {
    const list = images && images.length ? images : product.images;
    const main = document.getElementById("gallery-main-img");
    const thumbsEl = document.getElementById("product-thumbs");
    if (!list?.length) return;
    main.src = list[0].transformedUrl || list[0].url;
    main.alt = product.name;
    thumbsEl.innerHTML = list
      .map(
        (img, i) => `
      <button class="product-thumb ${i === 0 ? "is-active" : ""}" data-src="${img.transformedUrl || img.url}">
        <img src="${img.transformedUrl || img.url}" alt="${product.name} Bild ${i + 1}">
      </button>`
      )
      .join("");
    thumbsEl.querySelectorAll(".product-thumb").forEach((btn) => {
      btn.addEventListener("click", () => {
        main.src = btn.dataset.src;
        thumbsEl.querySelectorAll(".product-thumb").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      });
    });
  }

  function renderOptions() {
    const colorWrap = document.getElementById("color-options");
    const sizeWrap = document.getElementById("size-options");

    if (colorWrap) {
      colorWrap.innerHTML = colors
        .map(
          (c) => `
        <button class="swatch-color ${c.name === selectedColor ? "is-selected" : ""}" data-color="${c.name}" aria-label="${c.name}">
          <span class="clip">&#128206;</span>
          <span class="chip" style="background:${c.swatch || "#ccc"}"></span>
          <span class="label">${c.name}</span>
        </button>`
        )
        .join("");
      colorWrap.querySelectorAll("[data-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedColor = btn.dataset.color;
          renderOptions();
          setGallery(product.colorImages?.[selectedColor]);
          syncVariant();
        });
      });
    }

    if (sizeWrap) {
      sizeWrap.innerHTML = sizes
        .map((s) => {
          const available = isAvailable(selectedColor, s.name);
          return `<button class="swatch-size ${s.name === selectedSize ? "is-selected" : ""}"
            data-size="${s.name}" ${available ? "" : "disabled"}>${s.name}</button>`;
        })
        .join("");
      sizeWrap.querySelectorAll("[data-size]:not(:disabled)").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedSize = btn.dataset.size;
          renderOptions();
          syncVariant();
        });
      });
    }
  }

  function syncVariant() {
    const variant = findVariant(selectedColor, selectedSize);
    const priceEl = document.getElementById("product-price");
    const compareEl = document.getElementById("product-compare-price");
    const addBtn = document.getElementById("add-to-cart-btn");
    const stockNote = document.getElementById("stock-note");
    const qtyInput = document.getElementById("qty-input");

    if (!variant) {
      addBtn.disabled = true;
      addBtn.textContent = "Nicht verfügbar";
      return;
    }

    priceEl.textContent = money(variant.unitPrice.value, variant.unitPrice.currency);
    if (variant.compareAtPrice && variant.compareAtPrice.value > variant.unitPrice.value) {
      compareEl.textContent = money(variant.compareAtPrice.value, variant.compareAtPrice.currency);
      compareEl.style.display = "inline";
    } else {
      compareEl.style.display = "none";
    }

    const soldOut = variant.stock?.type === "LIMITED" && variant.stock.inStock <= 0;
    addBtn.disabled = soldOut;
    addBtn.textContent = soldOut ? "Ausverkauft" : "In den Warenkorb";

    if (variant.stock?.type === "LIMITED" && variant.stock.inStock <= 10 && !soldOut) {
      stockNote.textContent = `Nur noch ${variant.stock.inStock} auf Lager`;
    } else {
      stockNote.textContent = "";
    }

    if (qtyInput && variant.stock?.type === "LIMITED") {
      qtyInput.max = String(Math.max(1, variant.stock.inStock));
    }

    addBtn.onclick = async () => {
      addBtn.disabled = true;
      const original = addBtn.textContent;
      addBtn.textContent = "Wird hinzugefügt...";
      try {
        await Cart.addItem(variant.id, qty);
      } catch (err) {
        console.error(err);
        Cart.showToast("Hoppla, das hat nicht geklappt.");
      } finally {
        addBtn.disabled = false;
        addBtn.textContent = original;
      }
    };
  }

  function initQtyStepper() {
    const input = document.getElementById("qty-input");
    document.getElementById("qty-minus")?.addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      input.value = qty;
    });
    document.getElementById("qty-plus")?.addEventListener("click", () => {
      qty = Math.min(Number(input.max) || 99, qty + 1);
      input.value = qty;
    });
    input?.addEventListener("change", () => {
      qty = Math.max(1, Number(input.value) || 1);
      input.value = qty;
    });
  }

  function renderInfo() {
    const wrap = document.getElementById("info-accordion");
    if (!wrap || !product.additionalInformation?.length) return;
    wrap.innerHTML = product.additionalInformation
      .map(
        (info, i) => `
      <details ${i === 0 ? "open" : ""}>
        <summary>${info.title}</summary>
        <div class="body-html">${info.bodyHtml}</div>
      </details>`
      )
      .join("");
  }

  setGallery(product.colorImages?.[selectedColor] || product.images);
  renderOptions();
  syncVariant();
  initQtyStepper();
  renderInfo();
}

initProductPage();
