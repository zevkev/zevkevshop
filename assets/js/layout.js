import { Cart } from "./cart.js";

function headerHTML() {
  return `
  <header class="site-header rip rip--accent">
    <div class="tape header-tape"></div>
    <div class="container">
      <a class="site-logo" href="/index.html">ZevKev Merch</a>
      <button class="nav-toggle" id="nav-toggle" aria-label="Menü öffnen" aria-expanded="false">&#9776;</button>
      <nav class="site-nav" id="site-nav">
        <a href="/index.html">Home</a>
        <a href="/shop/index.html" data-nav="shop">Shop</a>
      </nav>
      <div class="header-actions">
        <button class="cart-button rip rip--accent" id="cart-open" aria-label="Warenkorb öffnen">
          <svg viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="2"><path d="M3 3h2l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg>
          <span class="cart-badge" id="cart-badge">0</span>
        </button>
      </div>
    </div>
  </header>`;
}

function cartDrawerHTML() {
  return `
  <div class="cart-backdrop" id="cart-backdrop"></div>
  <aside class="cart-drawer rip" id="cart-drawer" aria-hidden="true">
    <div class="cart-drawer-header">
      <h2>Dein Warenkorb</h2>
      <button class="cart-close" id="cart-close" aria-label="Schließen">&times;</button>
    </div>
    <div class="cart-items" id="cart-items"></div>
    <div class="receipt-tear"></div>
    <div class="cart-footer" id="cart-footer" style="display:none;">
      <div class="cart-subtotal"><span>Zwischensumme</span><span id="cart-subtotal">0,00 €</span></div>
      <a class="p-btn rip btn-accent" id="cart-checkout" style="width:100%; justify-content:center;">Zur Kasse</a>
    </div>
  </aside>`;
}

function footerHTML() {
  return `
  <div class="scissor-line"></div>
  <footer class="site-footer rip rip--accent">
    <div class="footer-links">
      <a href="/impressum.html">Impressum</a>
      <a href="/datenschutz.html">Datenschutz</a>
      <a href="/agb.html">AGB</a>
      <a href="/rueckgabe.html">Rückgabe &amp; FAQ</a>
    </div>
    <p class="footer-note">Offizieller ZevKev Merch &middot; Bestellabwicklung und Zahlung laufen sicher über Fourthwall.</p>
    <p class="footer-note">Mehr von ZevKev: <a href="https://zevkev.me" target="_blank" rel="noopener">zevkev.me</a></p>
  </footer>`;
}

export function mountLayout() {
  const headerSlot = document.getElementById("site-header");
  const footerSlot = document.getElementById("site-footer");
  if (headerSlot) headerSlot.outerHTML = headerHTML() + cartDrawerHTML();
  if (footerSlot) footerSlot.outerHTML = footerHTML();

  const nav = document.getElementById("site-nav");
  const path = window.location.pathname;
  if (path.includes("/shop/")) {
    nav.querySelector('[data-nav="shop"]')?.classList.add("is-active");
  }

  document.getElementById("nav-toggle")?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    document.getElementById("nav-toggle").setAttribute("aria-expanded", String(open));
  });

  document.getElementById("cart-open")?.addEventListener("click", () => Cart.openDrawer());
  document.getElementById("cart-close")?.addEventListener("click", () => Cart.closeDrawer());
  document.getElementById("cart-backdrop")?.addEventListener("click", () => Cart.closeDrawer());

  Cart.init();
}
