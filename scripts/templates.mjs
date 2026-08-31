function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHtml(html = "") {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function safeJsonForScriptTag(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

// Fourthwall repeats the same image set on every size of a given color, so a
// shirt with 6 colors x 8 sizes ships 48 identical-per-color image arrays.
// Deduplicate to one image set per color and strip fields the storefront
// never reads (sku/dimensions/weight) to keep generated pages lightweight.
function slimProductForEmbed(product) {
  const colorImages = {};
  for (const v of product.variants) {
    const colorName = v.attributes?.color?.name;
    if (colorName && !colorImages[colorName] && v.images?.length) {
      colorImages[colorName] = v.images;
    }
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    state: product.state,
    images: product.images,
    colorImages,
    variants: product.variants.map((v) => ({
      id: v.id,
      unitPrice: v.unitPrice,
      compareAtPrice: v.compareAtPrice,
      attributes: v.attributes,
      stock: v.stock,
    })),
    additionalInformation: product.additionalInformation,
  };
}

function formatPrice(value, currency) {
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

const HEAD_ICONS = `
<link rel="icon" type="image/x-icon" href="/assets/img/favicon.ico">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/css/base.css">
<link rel="stylesheet" href="/assets/css/paper.css">
<link rel="stylesheet" href="/assets/css/shop.css">`;

const ROUGH_EDGE_SVG = `
<svg width="0" height="0" style="position:absolute;">
  <filter id="rough-edge">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="5" result="noise" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" />
  </filter>
</svg>`;

export function renderProductPage(product, { siteUrl }) {
  const price = product.variants[0]?.unitPrice;
  const image = product.images?.[0]?.transformedUrl || product.images?.[0]?.url || `${siteUrl}/assets/img/og-default.png`;
  const description = stripHtml(product.description).slice(0, 155) || `${product.name} - jetzt im ZevKev Shop erhältlich.`;
  const title = `${product.name} | ZevKev Merch`;
  const pageUrl = `${siteUrl}/shop/p/${product.slug}/index.html`;
  const priceLabel = price ? formatPrice(price.value, price.currency) : "";

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">

${HEAD_ICONS}

<meta property="og:type" content="product">
<meta property="og:title" content="${esc(product.name)}">
<meta property="og:description" content="${esc(description)}${priceLabel ? " - " + esc(priceLabel) : ""}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${esc(pageUrl)}">
</head>
<body>
${ROUGH_EDGE_SVG}

<div id="site-header"></div>

<div class="page-body">
  <div class="container" style="display:flex; flex-direction:column; align-items:center;">

    <div class="product-page">
      <div class="product-gallery">
        <div class="product-gallery-main rip rip--photo">
          <img id="gallery-main-img" src="${esc(image)}" alt="${esc(product.name)}">
        </div>
        <div class="product-thumbs" id="product-thumbs"></div>
      </div>

      <div class="product-info rip rip--accent">
        <h1>${esc(product.name)}</h1>
        <div class="product-price-block">
          <span class="price-tag" id="product-price">${esc(priceLabel)}</span>
          <span class="price-compare" id="product-compare-price" style="display:none;"></span>
        </div>

        <p class="product-description">${esc(stripHtml(product.description))}</p>

        <div class="option-group">
          <div class="option-swatches" id="color-options"></div>
        </div>
        <div class="option-group">
          <div class="option-swatches" id="size-options"></div>
        </div>

        <div class="add-to-cart-row">
          <div class="qty-stepper">
            <button id="qty-minus" type="button" aria-label="Weniger">-</button>
            <input id="qty-input" type="number" min="1" value="1" inputmode="numeric">
            <button id="qty-plus" type="button" aria-label="Mehr">+</button>
          </div>
          <button class="p-btn rip btn-accent" id="add-to-cart-btn" type="button">In den Warenkorb</button>
        </div>
        <p class="stock-note" id="stock-note"></p>

        <div class="info-accordion" id="info-accordion"></div>
      </div>
    </div>

    <a href="/shop/index.html" class="p-btn rip" style="margin-top:10px;">&larr; Zurück zum Katalog</a>

  </div>
</div>

<div id="site-footer"></div>

<script type="application/json" id="product-data">${safeJsonForScriptTag(slimProductForEmbed(product))}</script>

<script type="module">
  import { mountLayout } from "/assets/js/layout.js";
  mountLayout();
</script>
<script type="module" src="/assets/js/product.js"></script>
</body>
</html>
`;
}
