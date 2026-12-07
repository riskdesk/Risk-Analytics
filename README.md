# Casino Risk Management – Risk Analysis Tool

A modular, browser-based analytical dashboard and investigation reporting platform for Casino Risk Management. Currently featuring **European Roulette** and **Common Blackjack** player and table risk analysis modules.

---

## 1. Project Structure

```text
Risk analysis Tool/
│
├── index.html                                   # Main application shell & entry point
├── Risk_Analysis_Tool_Blackjack_Portrait.html   # Untouched original single-file backup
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
│   ├── router.js                                # View fragment loader, module switching & drag-drop routing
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
│   ├── icons/
│   ├── images/
│   └── fonts/
│
└── README.md
```

---

## 2. Application Architecture

- **Vanilla ES Modules**: Built with standard HTML5, CSS3 custom properties, and native JavaScript ES modules (`<script type="module" src="js/app.js">`). No build step, bundler, or framework is required.
- **State Isolation**:
  - European Roulette state is encapsulated in `RState` (`js/roulette/state.js`).
  - Common Blackjack state is encapsulated in `B` (`js/blackjack/state.js`).
  - Switching between modules preserves loaded datasets, active filters, and expanded rows in each module without state contamination or duplicate event listeners.
- **Shared Shell & Fragment Routing**:
  - `index.html` provides the persistent sidebar navigation (`#ratSide`), mobile header/drawer (`.rat-mbar`), global loading modal (`#ld`), and floating tooltip (`#tip`).
  - `js/router.js` loads HTML fragments from `pages/*.html` into their respective view containers (`#ratViewEuro`, `#ratViewBj`, `#ratViewUc`), initializes each module's event bindings once, and routes window drag-and-drop file imports to the active module.

---

## 3. Running the Project Locally

Because the application uses native JavaScript ES modules (`import` / `export`) and fetches HTML fragments from `pages/`, it must be served over a local HTTP server rather than opened via the `file://` protocol.

### Option A: Python (built-in)
```bash
python -m http.server 8123
```
Then open `http://localhost:8123/index.html` in your browser.

### Option B: Node.js (`npx serve` or `http-server`)
```bash
npx serve -l 8123
```

### Option C: VS Code Live Server
Right-click `index.html` in VS Code and select **Open with Live Server**.

---

## 4. How to Add a New Analytical Module

1. **Create the HTML fragment**:
   Add `pages/my-new-module.html` with the module's root wrapper and controls.
2. **Create the CSS stylesheet** (if module-specific styles are needed):
   Add `css/pages/my-new-module.css` and link it in `index.html`.
3. **Create the JS module folder**:
   Create `js/my-new-module/` with `state.js`, `parser.js`, `calculations.js`, `rendering.js`, `events.js`, and `index.js`.
4. **Register in the Router (`js/router.js`)**:
   - Add a view container `<div id="ratViewMyModule" style="display:none"></div>` in `index.html`.
   - In `js/router.js`, call `ensureViewFragment('myModule', 'ratViewMyModule', 'pages/my-new-module.html', initMyModule)` when its navigation ID is selected, and assign `currentDropHandler` to its file import function.
5. **Mark as Live in Navigation (`js/navigation.js`)**:
   Add `live: true` to the corresponding item in `NAV_TREE`.

---

## 5. How to Add New Navigation Items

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

## 6. External Dependencies

External libraries are loaded via CDN and managed centrally:
- **SheetJS (`xlsx.full.min.js` v0.18.5)**: Included in `index.html` for parsing `.xlsx`, `.xls`, and `.csv` files in both modules.
- **jsPDF (`v2.5.1`) & jsPDF-AutoTable (`v3.8.2`)**: Lazy-loaded on demand via `loadLib()` in `js/shared/file-import.js` when generating Roulette or Blackjack PDF reports.
- **ExcelJS (`v4.4.0`)**: Lazy-loaded on demand via `loadLib()` in `js/shared/file-import.js` when exporting the multi-sheet Roulette Excel workbook.
- `loadLib()` caches script promises so each library is fetched only once per session.
