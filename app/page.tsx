"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import sheet from "./sheet-data.json";
import layout from "./sheet-layout.json";

type Cell = {
  v?: string;
  bg?: number[];
  fg?: number[];
  fs?: number;
  b?: number;
  it?: number;
  u?: number;
  h?: "LEFT" | "CENTER" | "RIGHT";
  va?: "TOP" | "MIDDLE" | "BOTTOM";
  w?: "WRAP" | "CLIP" | "OVERFLOW_CELL";
};

type PeriodKey = "all" | "1d" | "range" | "7d" | "30d" | "60d" | "90d" | "180d" | "365d";
type CategoryKey = "all" | "pistachio" | "kataifi" | "choco";
type ColumnLayout = "period" | "metric";
type ViewMode = "mobile" | "desktop" | "full" | "custom";
type MenuPanel = "products" | "periods" | "settings";

const CATEGORIES: Array<{ key: CategoryKey; label: string; detail: string; accent: string }> = [
  { key: "all", label: "All products", detail: "Pistachio, Kataifi & Chocos", accent: "#f8c94c" },
  { key: "pistachio", label: "Pistachio", detail: "Pistachio products only", accent: "#87cf63" },
  { key: "kataifi", label: "Kataifi", detail: "Kataifi products only", accent: "#ff9e5f" },
  { key: "choco", label: "Chocos", detail: "Chocolate products only", accent: "#c98cff" },
];

const PERIODS: Array<{ key: PeriodKey; label: string; detail: string }> = [
  { key: "all", label: "All periods", detail: "Combined view" },
  { key: "1d", label: "1 Day", detail: "15aug2026" },
  { key: "range", label: "Range", detail: "07jun2026_09jun2026" },
  { key: "7d", label: "7 Days", detail: "03jun2026_09jun2026" },
  { key: "30d", label: "30 Days", detail: "11may2026_09jun2026" },
  { key: "60d", label: "60 Days", detail: "11apr2026_09jun2026" },
  { key: "90d", label: "90 Days", detail: "12mar2026_09jun2026" },
  { key: "180d", label: "180 Days", detail: "12dec2025_09jun2026" },
  { key: "365d", label: "365 Days", detail: "10jun2025_09jun2026" },
];

const DATED_PERIOD_HEADERS = [
  { period: "1DAY", date: "15aug2026" },
  { period: "RANGE", date: "07jun2026_09jun2026" },
  { period: "7DAYS", date: "03jun2026_09jun2026" },
  { period: "30DAYS", date: "11may2026_09jun2026" },
  { period: "60DAYS", date: "11apr2026_09jun2026" },
  { period: "90DAYS", date: "12mar2026_09jun2026" },
  { period: "180DAYS", date: "12dec2025_09jun2026" },
  { period: "365DAYS", date: "10jun2025_09jun2026" },
] as const;

const METRIC_HEADERS = [
  "PRONE", "SALES$", "ADS$", "SALESQTY", "CTR", "CPC", "ACOS", "TACOS", "REFUNQTY",
  "REFUN$", "VELDAYS", "VELNEED", "PROMO", "REIMB", "PRA+P", "PRALL", "NETPAY", "SHIP",
] as const;

const LIVE_HEADERS: Record<number, string> = { 2: "PRICE", 3: "COG", 4: "BSR", 5: "STOCK" };

const PRODUCT_NAMES: Record<number, string> = {
  2: "BUTTER200", 3: "CREAM1KG", 4: "CREAM200", 5: "CREAM5KG", 6: "SAUCE700",
  9: "MINTDUB6", 10: "STRACOO6", 11: "DRIED10KG", 12: "DRIED180", 13: "DRIED180V2",
  14: "DRIED400", 15: "DRIED5KG", 16: "ROAST10KG", 17: "ROAST5KG", 18: "ROAST180", 19: "ROAST400",
  22: "12PACK", 23: "BLUE2", 24: "BROWN2", 25: "CARAMEL", 26: "COCO2", 27: "COOKIE",
  28: "DARK2", 29: "DARK200", 30: "HAZEL2", 31: "MATCHA2", 32: "MILK200", 33: "ORANGE2",
  34: "PUMP2", 35: "RASP160", 36: "STRAW2", 37: "WHITE200", 38: "MILK200V2", 39: "MILK100",
  40: "WHITE100", 41: "WHITE2", 42: "WHITE200V2", 43: "MILK2", 44: "WHITE200V3", 45: "BLUE100",
  46: "BROWN100", 47: "COOKIE2", 48: "RASP24",
};

const PERIOD_RANGES: Record<Exclude<PeriodKey, "all">, [number, number]> = {
  "1d": [6, 23],
  range: [24, 41],
  "7d": [42, 59],
  "30d": [60, 77],
  "60d": [78, 95],
  "90d": [96, 113],
  "180d": [114, 131],
  "365d": [132, 149],
};

const PERIOD_STARTS = [6, 24, 42, 60, 78, 96, 114, 132];
const METRICS_PER_PERIOD = 18;
const ZOOM_STEPS = [5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200] as const;
const ZOOM_PRESETS = [10, 20, 40, 60, 100] as const;

const datedHeaderFor = (cell: Cell, columnIndex: number) => {
  if (columnIndex < 6) return null;
  const periodIndex = Math.floor((columnIndex - 6) / METRICS_PER_PERIOD);
  const period = DATED_PERIOD_HEADERS[periodIndex];
  const metric = METRIC_HEADERS[(columnIndex - 6) % METRICS_PER_PERIOD];
  if (!period || !metric) return null;
  return {
    period: period.period,
    metric,
    date: period.date,
  };
};

const liveHeaderFor = (columnIndex: number) => LIVE_HEADERS[columnIndex]
  ? { period: "LIVE", metric: LIVE_HEADERS[columnIndex], date: "15aug2026" }
  : null;

const rgb = (color: number[] | undefined, fallback: string) =>
  color ? `rgb(${color[0]} ${color[1]} ${color[2]})` : fallback;

const align = (value: Cell["h"]) =>
  value === "LEFT" ? "flex-start" : value === "RIGHT" ? "flex-end" : "center";

const verticalAlign = (value: Cell["va"]) =>
  value === "TOP" ? "flex-start" : value === "BOTTOM" ? "flex-end" : "center";

const textAlign = (value: Cell["h"]) =>
  value === "LEFT" ? "left" : value === "RIGHT" ? "right" : "center";

const isHeaderRow = (row: Cell[]) =>
  row[0]?.v === "IMG" && row[1]?.v === "SKU" && row[2]?.v === "PRICE" && row[3]?.v === "COG";

const CATEGORY_LABELS: Record<string, string> = {
  PISTACHIO_TOTALS: "PISTACHIO",
  KATAIFI_TOTALS: "KATAIFI",
  CHOCO_TOTALS: "CHOCOS",
};

const CATEGORY_KEYS: Record<string, Exclude<CategoryKey, "all">> = {
  PISTACHIO_TOTALS: "pistachio",
  KATAIFI_TOTALS: "kataifi",
  CHOCO_TOTALS: "choco",
};

const prepareRow = (row: Cell[], isHeader: boolean, sourceRowIndex: number) => {
  const totalKey = row.slice(0, 4).find((cell) => cell.v?.endsWith("_TOTALS"))?.v;
  const categoryLabel = totalKey ? CATEGORY_LABELS[totalKey] : undefined;
  return row.map((cell, columnIndex) => {
    if (isHeader && columnIndex === 0) return { ...cell, v: "" };
    if (isHeader && columnIndex === 1) return { ...cell, v: "NAME" };
    if (columnIndex === 1 && PRODUCT_NAMES[sourceRowIndex]) return { ...cell, v: PRODUCT_NAMES[sourceRowIndex] };
    if (categoryLabel && columnIndex === 1) {
      return { ...cell, v: categoryLabel, fs: 8, h: "CENTER" as const, va: "MIDDLE" as const };
    }
    if (categoryLabel && (columnIndex === 0 || (columnIndex >= 2 && columnIndex <= 3))) return { ...cell, v: "" };
    return cell;
  });
};

export default function Home() {
  const [menuPanel, setMenuPanel] = useState<MenuPanel | null>(null);
  const [compactHeaders, setCompactHeaders] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>("kataifi");
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>("1d");
  const [columnLayout, setColumnLayout] = useState<ColumnLayout>("metric");
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [viewMode, setViewMode] = useState<ViewMode>("mobile");
  const viewportRef = useRef<HTMLElement>(null);
  const columns = layout.columnWidths as number[];
  const rows = layout.rowHeights as number[];
  const images = layout.images as Record<string, string>;
  const allRows = sheet.data as Cell[][];

  useEffect(() => {
    if (!menuPanel) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuPanel(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuPanel]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    let frame = 0;
    const containScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const maxLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const maxTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        const nextLeft = Math.min(maxLeft, Math.max(0, viewport.scrollLeft));
        const nextTop = Math.min(maxTop, Math.max(0, viewport.scrollTop));
        if (nextLeft !== viewport.scrollLeft) viewport.scrollLeft = nextLeft;
        if (nextTop !== viewport.scrollTop) viewport.scrollTop = nextTop;
      });
    };
    viewport.addEventListener("scroll", containScroll, { passive: true });
    return () => {
      viewport.removeEventListener("scroll", containScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const lastUsedRow = allRows.reduce(
    (last, row, rowIndex) =>
      row.some((cell) => String(cell.v ?? "").trim() !== "") || images[String(rowIndex)] ? rowIndex : last,
    -1,
  );
  const usedRows = allRows.slice(0, lastUsedRow + 1);
  const headerRowIndex = usedRows.findIndex(isHeaderRow);
  let activeCategory: Exclude<CategoryKey, "all"> | null = null;
  const categorizedRows = usedRows.flatMap((cells, sourceRowIndex) => {
    if (isHeaderRow(cells)) return [];
    const totalKey = cells.slice(0, 4).find((cell) => cell.v?.endsWith("_TOTALS"))?.v;
    if (totalKey && CATEGORY_KEYS[totalKey]) activeCategory = CATEGORY_KEYS[totalKey];
    return [{ cells, sourceRowIndex, isHeader: false, isTotal: Boolean(totalKey), category: activeCategory }];
  });
  const renderRows = [
    ...(headerRowIndex >= 0
      ? [{ cells: usedRows[headerRowIndex], sourceRowIndex: headerRowIndex, isHeader: true, isTotal: false, category: null }]
      : []),
    ...categorizedRows.filter((row) => selectedCategory === "all" || row.category === selectedCategory),
  ].map((row) => ({ ...row, cells: prepareRow(row.cells, row.isHeader, row.sourceRowIndex) }));

  const visibleColumns = useMemo(() => {
    const baseColumns = Array.from({ length: 6 }, (_, index) => index);
    if (selectedPeriod !== "all") {
      const [start, end] = PERIOD_RANGES[selectedPeriod];
      return [...baseColumns, ...Array.from({ length: end - start + 1 }, (_, i) => start + i)];
    }
    if (columnLayout === "period") return columns.map((_, index) => index);
    const metricColumns = Array.from({ length: METRICS_PER_PERIOD }, (_, metricOffset) =>
      PERIOD_STARTS.map((periodStart) => periodStart + metricOffset),
    ).flat();
    return [...baseColumns, ...metricColumns];
  }, [columnLayout, columns, selectedPeriod]);

  const contentWidths = columns.map((fallbackWidth, columnIndex) => {
    if (columnIndex === 0) return 20;
    let widest = columnIndex === 1 ? 48 : 34;
    renderRows.forEach(({ cells: row, isHeader }) => {
      const cell = row[columnIndex];
      if (!cell) return;
      const headerParts = isHeader ? datedHeaderFor(cell, columnIndex) : null;
      const liveParts = isHeader ? liveHeaderFor(columnIndex) : null;
      const lines = headerParts
        ? [headerParts.period, headerParts.metric, headerParts.date]
        : liveParts
          ? [liveParts.period, liveParts.metric, liveParts.date]
        : [String(cell.v ?? "").replace(/\s+/g, " ")];
      const fontSize = headerParts || liveParts ? 6.2 : cell.fs ?? 9;
      lines.forEach((line) => {
        widest = Math.max(widest, line.length * fontSize * 0.58 + 4);
      });
    });
    if (columnIndex === 1) return Math.min(70, Math.ceil(widest));
    return Math.min(64, Math.ceil(widest));
  });

  const fittedZoomFor = (columnIndexes: number[]) => {
    const availableWidth = viewportRef.current?.clientWidth ?? window.innerWidth;
    const contentWidth = columnIndexes.reduce((total, index) => total + contentWidths[index], 0);
    return Math.max(2, Math.min(100, Math.floor((availableWidth / contentWidth) * 100)));
  };

  const fitCurrentView = () => {
    const fittedZoom = fittedZoomFor(visibleColumns);
    setZoomLevel(fittedZoom);
  };

  useEffect(() => {
    if (viewMode !== "full") return;
    const refit = () => fitCurrentView();
    refit();
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [selectedPeriod, columnLayout, viewMode]);

  const rowHeightFor = (sourceRowIndex: number, isHeader: boolean, isTotal: boolean) => {
    if (isHeader) return compactHeaders ? 18 : 40;
    if (isTotal) return compactHeaders ? 16 : 20;
    if (images[String(sourceRowIndex)]) return 20;
    return Math.min(rows[sourceRowIndex] ?? 18, 18);
  };

  const gridStyle = {
    "--sheet-scale": zoomLevel / 100,
    "--header-height": `${compactHeaders ? 18 : 40}px`,
    "--image-column-width": `${contentWidths[0]}px`,
    gridTemplateColumns: visibleColumns.map((index) => `calc(${contentWidths[index]}px * var(--sheet-scale))`).join(" "),
  } satisfies CSSProperties & { "--sheet-scale": number; "--header-height": string; "--image-column-width": string };

  const applyZoom = (level: number) => {
    setZoomLevel(level);
    setViewMode(level === 100 ? "desktop" : "custom");
  };
  const zoomOut = () => applyZoom([...ZOOM_STEPS].reverse().find((level) => level < zoomLevel) ?? 2);
  const zoomIn = () => applyZoom(ZOOM_STEPS.find((level) => level > zoomLevel) ?? 200);

  const chooseViewMode = (mode: Exclude<ViewMode, "custom">) => {
    setViewMode(mode);
    if (mode === "desktop") {
      setZoomLevel(100);
    } else if (mode === "full") {
      setSelectedPeriod("all");
    }
    requestAnimationFrame(() => {
      viewportRef.current?.scrollTo({ left: 0, top: 0, behavior: "smooth" });
    });
  };

  const choosePeriod = (period: PeriodKey) => {
    setSelectedPeriod(period);
    requestAnimationFrame(() => {
      if (viewportRef.current) viewportRef.current.scrollLeft = 0;
    });
  };

  const chooseCategory = (category: CategoryKey) => {
    setSelectedCategory(category);
    requestAnimationFrame(() => {
      if (viewportRef.current) viewportRef.current.scrollTop = 0;
    });
  };

  const chooseLayout = (nextLayout: ColumnLayout) => {
    setColumnLayout(nextLayout);
    requestAnimationFrame(() => {
      if (viewportRef.current) viewportRef.current.scrollLeft = 0;
    });
  };

  return (
    <main className="workbook-shell">
      <section ref={viewportRef} className={`sheet-viewport ${viewMode === "desktop" ? "desktop-view" : "mobile-view"}`} aria-label={`${sheet.tab} spreadsheet`}>
        <div
          className={`sheet-grid${compactHeaders ? " compact-headers" : ""}`}
          style={gridStyle}
          role="table"
          aria-rowcount={renderRows.length}
          aria-colcount={visibleColumns.length}
        >
          {renderRows.map(({ cells: row, sourceRowIndex, isHeader, isTotal }) => (
            <div className="sheet-row" role="row" key={`row-${sourceRowIndex}`}>
              {visibleColumns.map((columnIndex) => {
                const cell = row[columnIndex];
                const image = columnIndex === 0 ? images[String(sourceRowIndex)] : undefined;
                const datedHeader = isHeader ? datedHeaderFor(cell, columnIndex) : null;
                const liveHeader = isHeader ? liveHeaderFor(columnIndex) : null;
                const cellStyle = {
                  height: `calc(${rowHeightFor(sourceRowIndex, isHeader, isTotal)}px * var(--sheet-scale))`,
                  width: `calc(${contentWidths[columnIndex]}px * var(--sheet-scale))`,
                  backgroundColor: rgb(cell.bg, "#fff"),
                  color: rgb(cell.fg, "#111"),
                  fontSize: `calc(${cell.fs ?? 9}px * var(--sheet-scale))`,
                  fontWeight: cell.b ? 700 : 400,
                  fontStyle: cell.it ? "italic" : "normal",
                  textDecoration: cell.u ? "underline" : "none",
                  justifyContent: align(cell.h),
                  alignItems: verticalAlign(cell.va),
                  textAlign: textAlign(cell.h),
                  whiteSpace: isHeader ? "normal" : "nowrap",
                } satisfies CSSProperties;
                return (
                  <div
                    className={`sheet-cell${isHeader ? " header-cell" : ""}${isTotal ? " total-cell" : ""}${columnIndex <= 1 ? " frozen-cell" : ""}${columnIndex === 0 ? " image-column" : columnIndex === 1 ? " name-column" : ""}`}
                    key={`${sourceRowIndex}-${columnIndex}`}
                    style={cellStyle}
                    role={isHeader ? "columnheader" : "cell"}
                    title={datedHeader ? `${datedHeader.period}\n${datedHeader.metric}\n${datedHeader.date}` : liveHeader ? `${liveHeader.period}\n${liveHeader.metric}\n${liveHeader.date}` : cell.v || undefined}
                  >
                    {isHeader && columnIndex === 0 ? (
                      <span className="image-column-header" aria-hidden="true">IMG</span>
                    ) : liveHeader ? (
                      <span className="live-header-value">
                        <span className="live-header-period">{liveHeader.period}</span>
                        <span className="live-header-metric">{liveHeader.metric}</span>
                        <span className="live-header-date">{liveHeader.date}</span>
                      </span>
                    ) : datedHeader ? (
                      <span className="dated-header-value">
                        <span className="dated-header-period">{datedHeader.period}</span>
                        <span className="dated-header-metric">{datedHeader.metric}</span>
                        <span className="dated-header-date">{datedHeader.date}</span>
                      </span>
                    ) : image ? (
                      <img
                        className="product-image"
                        src={image}
                        alt={row[1]?.v ? `${row[1].v} product` : "Product"}
                        loading="lazy"
                      />
                    ) : (
                      <span className="cell-value">{cell.v ?? ""}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <nav className="mobile-tab-bar" aria-label="Accounting navigation">
        <button className="mobile-tab active" type="button" aria-current="page" onClick={() => viewportRef.current?.scrollTo({ left: 0, top: 0, behavior: "smooth" })}>
          <span aria-hidden="true">▦</span><small>Sheet</small>
        </button>
        <button className="mobile-tab" type="button" onClick={() => setMenuPanel("products")}>
          <span aria-hidden="true">◉</span><small>Products</small>
        </button>
        <button className="mobile-tab" type="button" onClick={() => setMenuPanel("periods")}>
          <span aria-hidden="true">◷</span><small>Periods</small>
        </button>
        <button id="mobile-settings" className="mobile-tab" type="button" onClick={() => setMenuPanel("settings")}>
          <span aria-hidden="true">⚙</span><small>Settings</small>
        </button>
      </nav>

      {menuPanel ? (
        <div className="menu-backdrop" role="presentation" onMouseDown={() => setMenuPanel(null)}>
          <aside
            className="period-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="period-menu-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="period-menu-header">
              <div>
                <p className="period-menu-eyebrow">VLADBOT MOBILE</p>
                <h2 id="period-menu-title">{menuPanel === "products" ? "Products" : menuPanel === "periods" ? "Periods" : "Settings"}</h2>
              </div>
              <button className="menu-close" type="button" aria-label="Close menu" onClick={() => setMenuPanel(null)}>×</button>
            </div>

            {menuPanel === "settings" ? (
              <div className="settings-shortcuts" aria-label="Current sheet selections">
                <button type="button" onClick={() => setMenuPanel("products")}>
                  <span><small>Product</small>{CATEGORIES.find((category) => category.key === selectedCategory)?.label}</span>
                  <b>Change</b>
                </button>
                <button type="button" onClick={() => setMenuPanel("periods")}>
                  <span><small>Period</small>{PERIODS.find((period) => period.key === selectedPeriod)?.label}</span>
                  <b>Change</b>
                </button>
              </div>
            ) : null}

            {menuPanel === "products" ? (
              <section className="menu-section">
                <div className="menu-divider"><span>Product category</span></div>
                <div className="category-grid" role="group" aria-label="Product category">
                  {CATEGORIES.map((category) => (
                    <button
                      className={`category-option${selectedCategory === category.key ? " selected" : ""}`}
                      type="button"
                      aria-pressed={selectedCategory === category.key}
                      key={category.key}
                      onClick={() => chooseCategory(category.key)}
                    >
                      <i style={{ backgroundColor: category.accent }} aria-hidden="true" />
                      <span>{category.label}</span>
                      <small>{category.detail}</small>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {menuPanel === "periods" ? (
              <section className="menu-section">
                <div className="menu-divider period-divider"><span>Reporting period</span></div>
                <div className="period-grid">
                  {PERIODS.map((period) => (
                    <button
                      className={`period-option${selectedPeriod === period.key ? " selected" : ""}`}
                      type="button"
                      aria-pressed={selectedPeriod === period.key}
                      key={period.key}
                      onClick={() => choosePeriod(period.key)}
                    >
                      <span>{period.label}</span>
                      <small>{period.detail}</small>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {menuPanel === "settings" ? (
              <section className="menu-section">
            <div className="menu-divider zoom-divider"><span>Spreadsheet zoom</span></div>
            <section className="zoom-panel" aria-label="Spreadsheet zoom controls">
              <div className="zoom-stepper">
                <button
                  className="zoom-step-button"
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoomLevel <= 2}
                  onClick={zoomOut}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <output className="zoom-value" aria-live="polite">{zoomLevel}%</output>
                <button
                  className="zoom-step-button"
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoomLevel >= 300}
                  onClick={zoomIn}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
              <div className="zoom-presets" role="group" aria-label="Zoom presets">
                {ZOOM_PRESETS.map((level) => (
                  <button
                    className={`zoom-preset${zoomLevel === level ? " selected" : ""}`}
                    type="button"
                    aria-pressed={zoomLevel === level}
                    key={level}
                    onClick={() => applyZoom(level)}
                  >
                    {level}%
                  </button>
                ))}
              </div>
              <p>Slide with one finger. Zoom stays stable while you move around the sheet.</p>
            </section>

            <div className="menu-divider layout-divider"><span>Column order</span></div>
            <div className="layout-switch" role="group" aria-label="Column order">
              <button
                className={`layout-option${columnLayout === "metric" ? " selected" : ""}`}
                type="button"
                aria-pressed={columnLayout === "metric"}
                onClick={() => chooseLayout("metric")}
              >
                <span>By metric</span>
                <small>Sales together, ads together, and so on</small>
              </button>
              <button
                className={`layout-option${columnLayout === "period" ? " selected" : ""}`}
                type="button"
                aria-pressed={columnLayout === "period"}
                onClick={() => chooseLayout("period")}
              >
                <span>By period</span>
                <small>All columns for each period together</small>
              </button>
            </div>

            <div className="menu-divider"><span>First header row</span></div>
            <button
              className={`layout-option header-density-option header-line-toggle${compactHeaders ? " selected" : ""}`}
              type="button"
              aria-pressed={compactHeaders}
              aria-label={`Switch header to ${compactHeaders ? "3 lines" : "1 line"}`}
              onClick={() => setCompactHeaders((current) => !current)}
            >
              <span className="header-toggle-copy">
                <span>Header information</span>
                <small>{compactHeaders ? "Metric name only" : "Period, metric, and date"}</small>
              </span>
              <b className="header-line-count">{compactHeaders ? "1 LINE" : "3 LINES"}</b>
            </button>

            <p className="current-period">
              {viewMode === "mobile" ? "Mobile" : viewMode === "desktop" ? "Desktop" : viewMode === "full" ? "Full" : "Custom"} · Showing {CATEGORIES.find((category) => category.key === selectedCategory)?.label} · {PERIODS.find((period) => period.key === selectedPeriod)?.label} · {columnLayout === "metric" ? "By metric" : "By period"} · {Math.round(zoomLevel)}% zoom
            </p>
              </section>
            ) : null}
            <button className="apply-view-button" type="button" onClick={() => setMenuPanel(null)}>
              Open this view
            </button>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
