# ZevKev Merch Shop

Statischer, eigenständiger Merch-Katalog für den ZevKev Fourthwall-Shop.
Reines HTML/CSS/JS, kein Framework, gehostet auf GitHub Pages unter `shop.zevkev.me`.

## Wie es funktioniert

- Ein kleines Node-Build-Skript (`scripts/build.mjs`) holt beim Bauen der Seite
  alle Kollektionen &amp; Produkte über die **Fourthwall Storefront API** und
  generiert daraus statische Produktseiten (`shop/p/<slug>/index.html`) mit
  korrekten Social-Share-Vorschaubildern sowie die Katalogdaten
  (`shop/data/*.json`).
- Warenkorb &amp; "In den Warenkorb" laufen live im Browser gegen die
  Storefront API (Cart anlegen/ändern), "Zur Kasse" leitet zum gehosteten
  Fourthwall-Checkout auf `zevkev.me` weiter. Zahlung/Versand/Rechtliches
  laufen komplett über Fourthwall.
- GitHub Actions baut die Seite automatisch bei jedem Push **und alle 6
  Stunden**, damit neue/geänderte Produkte ohne manuellen Schritt im Katalog
  auftauchen.

## Sicherheit: welcher Schlüssel darf wohin

- **Storefront Token** (`ptkn_...`): von Fourthwall bewusst als öffentlicher
  Schlüssel gebaut (nur Lesezugriff auf Produkte + Warenkorb-Erstellung). Er
  wird als **GitHub Actions Repository Secret** hinterlegt, nie im Klartext
  committet. `scripts/build.mjs` generiert daraus `assets/js/config.js`
  (git-ignored, wird bei jedem Build neu erzeugt).
- **Basic-Auth-Zugangsdaten &amp; HMAC-Secret** (aus den Fourthwall-Einstellungen):
  werden in diesem Projekt **nirgends verwendet**. Das sind Zugangsdaten für
  die volle Fourthwall-Verwaltungs-API (Produkte/Bestellungen verwalten) -
  die dürfen niemals in ein öffentliches Repo oder in Client-Code.

## Lokale Vorschau

```bash
# Katalogdaten + Produktseiten einmal lokal bauen
FOURTHWALL_STOREFRONT_TOKEN=ptkn_dein_token npm run build

# irgendeinen statischen Server im Projektordner starten, z.B.
python -m http.server 8123
# dann im Browser: http://localhost:8123/index.html
```

## Setup auf GitHub (einmalig)

1. **Repo erstellen**: auf github.com &rarr; "New repository" &rarr; Name
   `zevkevshop` &rarr; **Public** (für kostenlose Pages nötig) &rarr; ohne README/.gitignore
   (ist hier schon alles vorhanden) &rarr; Create. Dann lokal in diesem Ordner:
   ```bash
   git config user.email "deine@email.de"
   git config user.name "Dein Name"
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<dein-user>/zevkevshop.git
   git push -u origin main
   ```
   Beim `push` öffnet Git für Windows normalerweise automatisch ein Browser-Login-Fenster
   für GitHub (Git Credential Manager) - kein manuelles Token nötig.
2. **Secret hinterlegen**: Repo &rarr; Settings &rarr; Secrets and variables &rarr;
   Actions &rarr; "New repository secret" &rarr; Name `FOURTHWALL_STOREFRONT_TOKEN`,
   Wert dein Storefront Token aus Fourthwall (Settings &rarr; For Developers).
3. **Pages aktivieren**: Repo &rarr; Settings &rarr; Pages &rarr; "Source" auf
   **GitHub Actions** stellen.
4. **Workflow laufen lassen**: Actions-Tab &rarr; "Build & Deploy Shop" &rarr;
   "Run workflow" (oder einfach warten/pushen). Nach dem ersten erfolgreichen
   Lauf ist die Seite unter `https://<dein-user>.github.io/zevkevshop/`
   erreichbar.
5. **Custom Domain**: Repo &rarr; Settings &rarr; Pages &rarr; "Custom domain" &rarr;
   `shop.zevkev.me` eintragen (die `CNAME`-Datei im Repo ist schon vorbereitet).
   Dann bei deinem DNS-Anbieter für `zevkev.me` einen **CNAME-Record**
   anlegen: `shop` &rarr; `<dein-user>.github.io`. (DNS-Änderung musst du selbst
   im DNS-Panel deines Domain-Anbieters vornehmen.)

## Projektstruktur

```
index.html              Merch-Landingpage (Hero + Moodboard)
shop/index.html         Produktkatalog (Filter + Grid)
shop/p/<slug>/          generiert - einzelne Produktseiten (git-ignored)
shop/data/*.json        generiert - Katalogdaten für den Client (git-ignored)
impressum.html / datenschutz.html / agb.html / rueckgabe.html
                        eigene Seiten, verlinken auf die jeweilige
                        Fourthwall-Seite (zevkev.me/pages/...)
assets/css/             base.css (Grundlagen/Cutting-Mat-Hintergrund),
                        paper.css (wiederverwendbare Papier-Komponenten),
                        shop.css (Shop-spezifisch: Karten, Warenkorb, Varianten)
assets/js/              fourthwall-api.js (API-Client), cart.js, catalog.js,
                        product.js, moodboard.js, layout.js (Header/Footer/Cart-Drawer),
                        config.js (generiert, git-ignored)
scripts/build.mjs       Build-Skript (Fetch + Seiten-Generierung)
scripts/templates.mjs   HTML-Template für generierte Produktseiten
.github/workflows/deploy.yml   Build + Deploy nach GitHub Pages
```

## Bekannte Einschränkung

Die Storefront API listet Produkte nur über Kollektionen auf (es gibt keinen
"alle Produkte"-Endpunkt ohne Kollektion). Der Shop hat aktuell eine
Kollektion **"All Products"**, die als Sammelbecken für den kompletten Katalog
dient - falls in Fourthwall neue Produkte angelegt werden, müssen sie in
mindestens eine öffentliche Kollektion aufgenommen werden, damit sie hier
auftauchen.
