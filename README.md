# Casino Risk Management – Risk Analysis Tool

A modular, browser-based analytical dashboard and investigation reporting platform for Casino Risk Management. Currently featuring **European Roulette** and **Common Blackjack** player and table risk analysis modules.

- **Production (GitHub Pages)**: [https://riskdesk.github.io/Risk-Analytics/](https://riskdesk.github.io/Risk-Analytics/)

---

## 1. Project Structure

```text
Risk analysis Tool/
│
├── index.html                                   # Main application shell & entry point
├── .nojekyll                                    # Disables Jekyll processing on GitHub Pages
├── .github/workflows/deploy-pages.yml           # GitHub Actions deployment workflow for GitHub Pages
├── Risk_Analysis_Tool_Blackjack_Portrait.html   # Untouched original single-file backup (dev reference)
│
├── pages/                                       # HTML view fragments loaded by the router
│   ├── european-roulette.html                   # European Roulette dashboard view
│   ├── common-blackjack.html                    # Common Blackjack dashboard view
│   └── under-construction.html                  # Reusable Under Construction view
│
├── css/                                         # Modular stylesheets
│   ├── variables.css                            # Light/dark theme tokens & sidebar variables
│   ├── global.css                               # Base resets, typography, scrollbar styling
│   ├── layout.css                               # App shell, containers, grid layouts (.g2, .g3)
│   ├── components.css                           # Cards, chips, sticky filters, KPIs, tables, loading modal, tooltip
│   ├── navigation.css                           # Sidebar, collapsible tree, mobile drawer, Under Construction
│   └── pages/
│       ├── european-roulette.css                # Roulette wheel, heatmap, rank bars & dealer table styles
│       └── common-blackjack.css                 # Blackjack-specific filter & control styles
│
├── js/                                          # ES Module JavaScript architecture
│   ├── app.js                                   # Application bootstrap & initialization
│   ├── navigation.js                            # Sidebar navigation hierarchy, icons, drawer & collapse logic
│   ├── router.js                                # Subpath-safe view fragment loader & drag-drop routing
│   ├── components.js                            # Shared UI helpers (Under Construction renderer, table sorting)
│   │
│   ├── shared/                                  # Cross-module utilities
│   │   ├── dom.js                               # DOM query ($), HTML escaping (esc), PDF text sanitizer (pu)
│   │   ├── formatting.js                        # Currency (eur, sg), percentage, compact numbers & date parsing
│   │   ├── file-import.js                       # FileReader wrapper, dynamic script loader (loadLib), SVG-to-PNG
│   │   ├── loading.js                           # Global progress ring (#ld) controller (prog, showLoading, hideLoading)
│   │   └── utilities.js                         # Math helpers (sum, sd, R2), hex conversion, Excel column letters
│   │
│   ├── roulette/                                # European Roulette analytical module
│   │   ├── index.js                             # Module initializer & public import hook
│   │   ├── state.js                             # Wheel geometry (ORDER, RED, SECT), bet types & isolated state (RState)
│   │   ├── parser.js                            # Position normalization, round winning-number inference & file import
│   │   ├── calculations.js                      # Coverage-split aggregation, sector concentration, dealer z-score & validation
│   │   ├── filters.js                           # Multi-dimensional filtering, date presets & reset logic
│   │   ├── rendering.js                         # Dashboard & dealer collusion section DOM rendering
│   │   ├── charts.js                            # SVG wheel, square-root colour scale, bar/line charts & dealer scatter plot
│   │   └── events.js                            # Roulette event listeners, table sorting & wheel hover tooltips
│   │
│   ├── blackjack/                               # Common Blackjack analytical module
│   │   ├── index.js                             # Module initializer & public API (window.BJ)
│   │   ├── state.js                             # Betting categories (CATS, CC) & isolated state (B)
│   │   ├── parser.js                            # Spreadsheet validation, summary exclusion, deduplication & import
│   │   ├── calculations.js                      # Round grouping, category matrices & empirical dealer deviation (σ)
│   │   ├── filters.js                           # Dynamic filter bar generation, active filter chips & reset logic
│   │   ├── rendering.js                         # KPIs, category tabs, expandable round table & dealer/table views
│   │   ├── charts.js                            # Grouped bar, cumulative line, donut, diverging bars & category heatmaps
│   │   └── events.js                            # Blackjack event delegation (search, pagination, sorting, expand)
│   │
│   └── exports/                                 # Reporting & data export modules
│       ├── roulette-pdf.js                      # A4 Landscape Roulette Exposure & Results PDF report
│       ├── roulette-excel.js                    # 8-sheet ExcelJS workbook with formulas & conditional formatting
│       ├── blackjack-pdf.js                     # A4 Portrait Confidential Blackjack Risk Investigation PDF report
│       └── blackjack-csv.js                     # 6 specialized UTF-8 BOM CSV exports for Blackjack
│
├── assets/                                      # Static assets directory
│   ├── icons/favicon.svg                        # Application shield favicon
│   ├── images/
│   └── fonts/
│
└── README.md
```

---

## 2. Environments: Local Development vs. GitHub Pages Production

The application is environment-agnostic and works identically in both **Local Development** and **GitHub Pages Production** without any build step or hardcoded URLs:
- All stylesheets and scripts in `index.html` use explicit relative paths (`./css/...`, `./js/app.js`).
- `js/router.js` resolves HTML fragments via `new URL('../pages/' + pageFile, import.meta.url).href`, ensuring fragment fetching works whether hosted at root (`/`) or under a repository subpath (`/Risk-Analytics/`).

### A. Running Locally (Development & Testing)
Start a local static HTTP server in the project root:

```bash
python -m http.server 8123
```
Open your local browser to test and verify changes before committing.

### B. Publishing to GitHub Pages (Production)
1. Verify all changes locally first.
2. Stage and commit approved changes:
   ```bash
   git status
   git add -A
   git commit -m "Describe your approved change"
   ```
3. Push to the `main` branch:
   ```bash
   git push origin main
   ```
4. **Automatic Deployment**: Pushing to `main` triggers `.github/workflows/deploy-pages.yml`, which packages only the production runtime files (`index.html`, `.nojekyll`, `pages/`, `css/`, `js/`, `assets/`) and publishes them to:
   **https://riskdesk.github.io/Risk-Analytics/**

*(Note: In your GitHub repository under **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**—or **Deploy from a branch (`main` / `/root`)**—both are fully supported).*

---

## 3. How to Add a New Analytical Module

1. **Create the HTML fragment**:
   Add `pages/my-new-module.html` with the module's root wrapper and controls.
2. **Create the CSS stylesheet** (if module-specific styles are needed):
   Add `css/pages/my-new-module.css` and link it in `index.html`.
3. **Create the JS module folder**:
   Create `js/my-new-module/` with `state.js`, `parser.js`, `calculations.js`, `rendering.js`, `events.js`, and `index.js`.
4. **Register in the Router (`js/router.js`)**:
   - Add a view container `<div id="ratViewMyModule" style="display:none"></div>` in `index.html`.
   - In `js/router.js`, call `ensureViewFragment('myModule', 'ratViewMyModule', 'my-new-module.html', initMyModule)` when its navigation ID is selected, and assign `currentDropHandler` to its file import function.
5. **Mark as Live in Navigation (`js/navigation.js`)**:
   Add `live: true` to the corresponding item in `NAV_TREE`.

---

## 4. How to Add New Navigation Items

Open `js/navigation.js` and edit `NAV_TREE`:
- **Add a leaf item** under an existing category:
  ```js
  { id: 'pa-new-game', label: 'New Game', icon: 'roulette' }
  ```
- **Add a nested group**:
  ```js
  {
    id: 'pa-category', label: 'Category Name', icon: 'tables',
    children: [
      { id: 'pa-sub-1', label: 'Submodule 1', live: true },
      { id: 'pa-sub-2', label: 'Submodule 2' }
    ]
  }
  ```
- Any item without `live: true` (and not mapped to a custom module in `js/router.js`) automatically displays the reusable **Under Construction** screen with its full breadcrumb trail (`Section → Category → Module`).

---

## 5. External Dependencies

External libraries are loaded via HTTPS CDN and managed centrally:
- **SheetJS (`xlsx.full.min.js` v0.18.5)**: Included in `index.html` for parsing `.xlsx`, `.xls`, and `.csv` files in both modules.
- **jsPDF (`v2.5.1`) & jsPDF-AutoTable (`v3.8.2`)**: Lazy-loaded on demand via `loadLib()` in `js/shared/file-import.js` when generating Roulette or Blackjack PDF reports.
- **ExcelJS (`v4.4.0`)**: Lazy-loaded on demand via `loadLib()` in `js/shared/file-import.js` when exporting the multi-sheet Roulette Excel workbook.
- `loadLib()` caches script promises so each library is fetched only once per session.
