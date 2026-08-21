import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);
const readProjectFile = (relativePath) => readFile(new URL(relativePath, projectRoot), "utf8");

test("publishes the filter and zoom menu with cache-safe assets", async () => {
  const [html, css, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /VLADBOT Accounting — Non-Overlapping Menu/);
  assert.match(html, /styles\.css\?v=20/);
  assert.match(html, /app\.js\?v=20/);
  assert.equal((html.match(/data-period=/g) ?? []).length, 9);
  assert.equal((html.match(/data-category=/g) ?? []).length, 4);
  assert.equal((html.match(/data-layout=/g) ?? []).length, 2);
  assert.match(javascript, /compact-headers-toggle/);
  assert.match(javascript, /"365d":\[132,149\]/);
  assert.match(javascript, /PERIOD_STARTS=\[6,24,42,60,78,96,114,132\]/);
  assert.match(javascript, /METRICS_PER_PERIOD=18/);
  assert.match(javascript, /metricColumns\.push\(periodStart\+metricOffset\)/);
  assert.match(javascript, /period:'1DAY',date:'15aug2026'/);
  assert.match(javascript, /period:'RANGE',date:'07jun2026_09jun2026'/);
  assert.match(javascript, /period:'365DAYS',date:'10jun2025_09jun2026'/);
  assert.match(javascript, /METRIC_HEADERS=\['PRONE','SALES\$','ADS\$','SALESQTY','CTR','CPC','ACOS','TACOS','REFUNQTY','REFUN\$','VELDAYS','VELNEED','PROMO','REIMB','PRA\+P','PRALL','NETPAY','SHIP'\]/);
  assert.match(css, /\.menu-backdrop\[hidden\]\s*\{[^}]*display:\s*none\s*!important/s);
  assert.match(css, /\.layout-option\.selected/);
  assert.match(css, /\.category-option\.selected/);
  assert.match(css, /\.apply-view-button/);
  assert.match(css, /\.dated-header-date/);
});

test("uses exact LIVE and 1d headers and pins each total beneath the header", async () => {
  const [css, javascript] = await Promise.all([
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(javascript, /LIVE_HEADERS=\{2:'PRICE',3:'COG',4:'BSR',5:'STOCK'\}/);
  assert.match(javascript, /liveHeaderFor=ci=>/);
  assert.match(javascript, /metric:LIVE_HEADERS\[ci\],date:'15aug2026'/);
  assert.match(javascript, /className='live-header-value'/);
  assert.match(javascript, /\['live-header-date',liveParts\.date\]/);
  assert.match(javascript, /liveParts\.period\+'\\n'\+liveParts\.metric\+'\\n'\+liveParts\.date/);
  assert.match(javascript, /isTotal:Boolean\(totalKey\)/);
  assert.match(javascript, /isTotal\?' total-cell':''/);
  assert.match(javascript, /--header-height/);
  assert.match(css, /\.sheet-cell\.total-cell\s*\{[^}]*position:\s*sticky[^}]*top:\s*calc\(var\(--header-height\) \* var\(--sheet-scale\)\)/s);
  assert.match(css, /\.sheet-cell\.header-cell\s*\{[^}]*background:\s*#000000\s*!important[^}]*box-shadow:\s*none/s);
  assert.match(css, /\.sheet-cell\.total-cell\s*\{[^}]*background:\s*#000000\s*!important[^}]*box-shadow:\s*none/s);
  assert.match(css, /\.sheet-cell\.name-column\s*\{[^}]*box-shadow:\s*none/s);
  assert.match(css, /\.live-header-value\s*\{[^}]*flex-direction:\s*column/s);
  assert.match(css, /\.live-header-date\s*\{[^}]*font-size:\s*calc\(5\.8px \* var\(--sheet-scale\)\)/s);
  assert.match(css, /\.dated-header-value\s*\{[^}]*flex-direction:\s*column/s);
});

test("offers zoom-out-first controls and scales only the spreadsheet", async () => {
  const [html, css, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /id="zoom-out"/);
  assert.match(html, /id="zoom-in"/);
  assert.equal((html.match(/data-zoom=/g) ?? []).length, 5);
  assert.match(html, /data-zoom="20"/);
  assert.match(html, /data-zoom="40"/);
  assert.match(html, /data-zoom="100"/);
  assert.match(javascript, /ZOOM_STEPS=\[5,8,10,12,15,20,25,30,40,50,60,70,80,90,100,110,125,150,175,200\]/);
  assert.match(javascript, /grid\.style\.setProperty\('--sheet-scale',String\(zoomLevel\/100\)\)/);
  assert.match(javascript, /find\(level=>level<zoomLevel\)\|\|2/);
  assert.match(javascript, /find\(level=>level>zoomLevel\)\|\|300/);
  assert.match(css, /\.zoom-step-button/);
  assert.match(css, /\.zoom-preset\.selected/);
});

test("scales typography and content-sized columns together without body wrapping", async () => {
  const [css, javascript] = await Promise.all([
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(javascript, /adaptiveWidths=renderRows/);
  assert.match(javascript, /measureContext\.measureText\(line\)\.width\+4/);
  assert.match(javascript, /replace\(\/\\s\+\/g,' '\)/);
  assert.match(javascript, /grid\.dataset\.baseWidth/);
  assert.match(javascript, /gridTemplateColumns=visible\.map\(i=>'calc\('/);
  assert.match(javascript, /fontSize:'calc\('\+\(cell\.fs\|\|9\)\+'px \* var\(--sheet-scale\)\)'/);
  assert.match(javascript, /whiteSpace:isHeader\?'normal':'nowrap'/);
  assert.match(css, /padding:\s*calc\(1px \* var\(--sheet-scale\)\) calc\(2px \* var\(--sheet-scale\)\)/);
  assert.match(css, /font-size:\s*calc\(7px \* var\(--sheet-scale\)\)/);
  assert.match(css, /\.cell-value\s*\{[^}]*white-space:\s*nowrap/s);
  assert.match(css, /\.dated-header-value\s*\{[^}]*flex-direction:\s*column/s);
});

test("uses bottom-only mobile navigation and bounded sticky headers", async () => {
  const [html, css, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.equal((html.match(/data-view-mode=/g) ?? []).length, 0);
  assert.equal((html.match(/class="mobile-tab(?: active)?"/g) ?? []).length, 4);
  assert.doesNotMatch(html, /class="mobile-app-bar"/);
  assert.match(html, /id="mobile-settings"/);
  assert.match(html, /class="mobile-tab-bar"/);
  assert.match(html, /<small>Sheet<\/small>/);
  assert.match(html, /<small>Products<\/small>/);
  assert.match(html, /<small>Periods<\/small>/);
  assert.match(html, /<small>Settings<\/small>/);
  assert.match(javascript, /document\.querySelectorAll\('\[data-mobile-menu\]'\)/);
  assert.doesNotMatch(javascript, /textContent='IMG'/);
  assert.doesNotMatch(css, /\.image-column-header/);
  assert.match(javascript, /fitCurrentView=/);
  assert.match(css, /\.workbook-shell\s*\{[^}]*width:\s*min\(100vw, 480px\)/s);
  assert.match(css, /\.sheet-viewport\s*\{[^}]*top:\s*0[^}]*bottom:\s*var\(--mobile-bottom-height\)/s);
  assert.match(css, /\.sheet-viewport\s*\{[^}]*overscroll-behavior:\s*none[^}]*isolation:\s*isolate[^}]*clip-path:\s*inset\(0\)/s);
  assert.match(css, /\.sheet-grid\s*\{[^}]*position:\s*relative[^}]*isolation:\s*isolate/s);
  assert.match(css, /\.sheet-cell\.header-cell\s*\{[^}]*position:\s*sticky[^}]*top:\s*0/s);
  assert.match(css, /\.mobile-tab-bar/);
  assert.match(css, /\.sheet-viewport\.mobile-view/);
  assert.match(css, /touch-action:\s*pan-x pan-y/);
  assert.doesNotMatch(css, /--mobile-top-height/);
  assert.doesNotMatch(css, /\.mobile-settings-button/);
  assert.doesNotMatch(html, /floating-action|middle-button/);
});

test("starts on Kataifi one day with stable app-like touch movement", async () => {
  const [html, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /data-category="kataifi" aria-pressed="true"/);
  assert.match(html, /data-period="1d" aria-pressed="true"/);
  assert.match(html, /maximum-scale=1, user-scalable=no/);
  assert.match(javascript, /selectedPeriod='1d',selectedCategory='kataifi',columnLayout='metric',zoomLevel=100,viewMode='mobile'/);
  assert.match(html, /data-zoom="100" aria-pressed="true"/);
  assert.match(html, /Slide with one finger\. Zoom stays stable/);
  assert.doesNotMatch(javascript, /touchstart|touchmove|pinchStart|touchDistance|touchCenter/);
});

test("uses compact rows, tight columns, and clamps scrolling to the app frame", async () => {
  const [css, javascript] = await Promise.all([
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(javascript, /if\(ci===0\)return 20/);
  assert.match(css, /\.sheet-cell\.image-column\s*\{[^}]*padding-left:\s*0[^}]*padding-right:\s*0/s);
  assert.match(javascript, /ci===1\?Math\.min\(70/);
  assert.match(javascript, /rowHeightFor=.*isHeader\?\(compactHeaders\?18:40\):isTotal\?\(compactHeaders\?16:20\)/);
  assert.match(javascript, /--header-height',\(compactHeaders\?18:40\)\+'px'/);
  assert.match(javascript, /maxLeft=Math\.max\(0,mount\.scrollWidth-mount\.clientWidth\)/);
  assert.match(javascript, /maxTop=Math\.max\(0,mount\.scrollHeight-mount\.clientHeight\)/);
  assert.match(css, /html,\s*body\s*\{[^}]*position:\s*fixed[^}]*overscroll-behavior:\s*none/s);
  assert.match(css, /\.workbook-shell\s*\{[^}]*position:\s*fixed[^}]*height:\s*100%/s);
});

test("opens focused product, period, and settings panels from the top", async () => {
  const [html, css, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /data-mobile-menu="products"/);
  assert.match(html, /data-mobile-menu="periods"/);
  assert.match(html, /data-mobile-menu="settings"/);
  assert.match(html, /data-menu-section="products"/);
  assert.match(html, /data-menu-section="periods"/);
  assert.match(html, /data-menu-section="settings"/);
  assert.match(html, /class="settings-shortcuts"/);
  assert.match(html, /data-open-panel="products"/);
  assert.match(html, /data-open-panel="periods"/);
  assert.match(javascript, /panel==='products'\?'Products':panel==='periods'\?'Periods':'Settings'/);
  assert.match(javascript, /section\.hidden=section\.dataset\.menuSection!==panel/);
  assert.match(javascript, /\[data-open-panel\]/);
  assert.match(css, /\.menu-backdrop\s*\{[^}]*align-items:\s*flex-start/s);
  assert.match(html, /class="period-menu-body"/);
  assert.match(css, /\.period-menu\s*\{[^}]*max-height:\s*min\(68dvh, 560px\)[^}]*display:\s*flex[^}]*overflow:\s*hidden/s);
  assert.match(css, /\.period-menu-body\s*\{[^}]*flex:\s*1 1 auto[^}]*overflow-y:\s*auto[^}]*overscroll-behavior:\s*contain/s);
  assert.match(css, /\.apply-view-button\s*\{[^}]*position:\s*relative[^}]*flex:\s*0 0 auto/s);
  assert.match(css, /\.menu-close:focus-visible\s*\{[^}]*outline:\s*2px solid #8db3ff/s);
});

test("offers an explicit one-line or three-line sticky header setting", async () => {
  const [html, css, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /id="compact-headers-toggle"/);
  assert.match(html, /id="header-lines-value" class="header-line-count">3 LINES/);
  assert.match(html, /id="header-lines-detail">Period, metric, and date/);
  assert.match(html, /aria-label="Switch header to 1 line"/);
  assert.match(javascript, /compactHeaders=!compactHeaders/);
  assert.match(javascript, /headerLinesValue\.textContent=compactHeaders\?'1 LINE':'3 LINES'/);
  assert.match(javascript, /headerLinesDetail\.textContent=compactHeaders\?'Metric name only':'Period, metric, and date'/);
  assert.match(javascript, /grid\.className='sheet-grid'\+\(compactHeaders\?' compact-headers':''\)/);
  assert.match(css, /\.header-line-toggle/);
  assert.match(css, /\.header-line-count/);
  assert.match(css, /\.sheet-grid\.compact-headers \.live-header-period/);
  assert.match(css, /\.sheet-grid\.compact-headers \.dated-header-date/);
  assert.match(css, /display:\s*none/);
});

test("replaces SKU with the supplied NAME values and freezes names beside images", async () => {
  const [css, javascript] = await Promise.all([
    readProjectFile("docs/styles.css"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(javascript, /PRODUCT_NAMES=\{2:'BUTTER200'/);
  assert.match(javascript, /19:'ROAST400'/);
  assert.match(javascript, /48:'RASP24'/);
  assert.match(javascript, /isHeader&&ci===1\)return\{\.\.\.cell,v:'NAME'\}/);
  assert.match(javascript, /ci<=1\?' frozen-cell':''/);
  assert.match(javascript, /--image-column-width/);
  assert.match(css, /\.sheet-cell\.name-column\s*\{[^}]*left:\s*calc\(var\(--image-column-width\) \* var\(--sheet-scale\)\)/s);
});

test("filters categories and periods independently", async () => {
  const [html, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /data-category="kataifi"/);
  assert.match(html, /data-category="choco"/);
  assert.match(html, /data-period="1d"/);
  assert.match(html, /data-period="7d"/);
  assert.match(javascript, /selectedCategory='kataifi',columnLayout='metric'/);
  assert.match(javascript, /selectedCategory==='all'\|\|entry\.category===selectedCategory/);
  assert.match(javascript, /selectedPeriod!=='all'/);
  assert.match(javascript, /CATEGORY_KEYS=\{PISTACHIO_TOTALS:'pistachio',KATAIFI_TOTALS:'kataifi',CHOCO_TOTALS:'choco'\}/);
  assert.match(javascript, /applyButton\.addEventListener\('click',closeMenu\)/);
});

test("uses a three-line period, metric, and date header", async () => {
  const javascript = await readProjectFile("docs/app.js");

  assert.match(javascript, /datedHeaderFor=/);
  assert.match(javascript, /dated-header-period/);
  assert.match(javascript, /dated-header-metric/);
  assert.match(javascript, /dated-header-date/);
  assert.match(javascript, /headerParts\.period\+'\\n'\+headerParts\.metric\+'\\n'\+headerParts\.date/);
});

test("orders all-period columns by metric and keeps every column once", () => {
  const base = [0, 1, 2, 3, 4, 5];
  const periodStarts = [6, 24, 42, 60, 78, 96, 114, 132];
  const metricColumns = [];

  for (let metricOffset = 0; metricOffset < 18; metricOffset += 1) {
    periodStarts.forEach((periodStart) => metricColumns.push(periodStart + metricOffset));
  }

  const visible = [...base, ...metricColumns];
  assert.equal(visible.length, 150);
  assert.equal(new Set(visible).size, 150);
  assert.deepEqual(visible.slice(0, 6), base);
  assert.deepEqual(visible.slice(6, 14), [6, 24, 42, 60, 78, 96, 114, 132]);
  assert.deepEqual(visible.slice(14, 22), [7, 25, 43, 61, 79, 97, 115, 133]);
});

test("supports every independent menu close path", async () => {
  const [html, javascript] = await Promise.all([
    readProjectFile("docs/index.html"),
    readProjectFile("docs/app.js"),
  ]);

  assert.match(html, /id="menu-close"/);
  assert.match(html, /id="apply-view"/);
  assert.match(javascript, /closeButton\.addEventListener\('click',closeMenu\)/);
  assert.match(javascript, /applyButton\.addEventListener\('click',closeMenu\)/);
  assert.match(javascript, /event\.target===backdrop/);
  assert.match(javascript, /event\.key==='Escape'/);
  assert.match(javascript, /backdrop\.hidden=true/);
});

test("keeps clean frozen category labels", async () => {
  const javascript = await readProjectFile("docs/app.js");

  assert.match(javascript, /PISTACHIO_TOTALS:'PISTACHIO'/);
  assert.match(javascript, /KATAIFI_TOTALS:'KATAIFI'/);
  assert.match(javascript, /CHOCO_TOTALS:'CHOCOS'/);
  assert.doesNotMatch(javascript, /v:totalLabel/);
});
