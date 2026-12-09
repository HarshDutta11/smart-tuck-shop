import {
  computePrintQuote,
  escapeHtml,
  formatINR,
  statusPillClass,
} from "./format.js";
import {
  clayPrintIconSvg,
  clayStoreIconSvg,
  itemIllustrationSvg,
  printModeIconSvg,
  showcaseKioskHtml,
  sidednessDiagramSvg,
} from "./graphics.js";

const CATEGORIES = ["All", "Notebooks", "Pens", "Geometry", "Files", "Hostel & Sports"];

export function renderStudentPortal(container, state, ui, actions) {
  const { inventory, print_jobs: printJobs, pickup_orders: pickupOrders, settings } = state;

  const basketCount = ui.basket.reduce((sum, entry) => sum + entry.qty, 0);
  const readyPinsCount = printJobs.filter((j) => j.status === "Paid - Ready for PIN").length;
  const basketTotal = ui.basket.reduce((sum, entry) => {
    const item = inventory.find((i) => i.id === entry.id);
    return sum + (item ? item.price * entry.qty : 0);
  }, 0);

  const heroHtml = `
    <section class="editorial-hero" aria-label="Smart Tuck Shop overview">
      <div>
        <div class="editorial-eyebrow">Block-C Campus Stationery &amp; Print Studio</div>
        <h2 class="editorial-headline">Print. Pay. Pickup.</h2>
        <p class="editorial-lead">
          Upload A4 PDFs, check live stationery stock &amp; restock ETAs, and collect everything at the counter with a 4-digit PIN.
        </p>

        <div class="quick-launch-stack">
          <button
            type="button"
            class="mode-pastel-btn pastel-olive ${ui.studentTab === "stock" ? "is-active" : ""}"
            data-student-tab="stock"
          >
            <div class="mode-pastel-left">
              ${clayStoreIconSvg()}
              <div>
                <div class="pastel-card-title">Stationery Store ${basketCount > 0 ? `(${basketCount})` : ""}</div>
                <div class="pastel-card-sub">Notebooks, pens, files, shuttlecocks &amp; study tables</div>
              </div>
            </div>
            <span class="mode-arrow" aria-hidden="true">→</span>
          </button>

          <button
            type="button"
            class="mode-pastel-btn pastel-blush ${ui.studentTab === "print" ? "is-active" : ""}"
            data-student-tab="print"
          >
            <div class="mode-pastel-left">
              ${clayPrintIconSvg()}
              <div>
                <div class="pastel-card-title">A4 Self-Print ${readyPinsCount > 0 ? `(${readyPinsCount} Ready)` : ""}</div>
                <div class="pastel-card-sub">B&amp;W / Color PDF + 4-digit Counter PIN</div>
              </div>
            </div>
            <span class="mode-arrow" aria-hidden="true">→</span>
          </button>
        </div>

        <div class="row-between" style="margin-top:16px;">
          <span class="text-xs text-muted">
            UPI Counter ID: <span class="tabular">${escapeHtml(settings.upi_id)}</span>
          </span>
          <span class="pill pill-sky text-xs">
            Student: <strong>${escapeHtml(ui.studentName || "Walk-in / Guest")}</strong>
          </span>
        </div>
      </div>

      <div>
        ${showcaseKioskHtml(state)}
      </div>
    </section>
  `;

  const floatingCartHtml =
    ui.studentTab === "stock" && basketCount > 0
      ? `
        <div class="floating-cart-bar" role="region" aria-label="Pickup cart summary">
          <div>
            <strong class="tabular">${basketCount} item${basketCount === 1 ? "" : "s"}</strong>
            <span style="opacity:0.78; margin-left:6px;">in pickup list · <span class="tabular">${escapeHtml(formatINR(basketTotal))}</span></span>
          </div>
          <button type="button" class="floating-cart-cta" id="floating-view-cart-btn">
            View Pickup List →
          </button>
        </div>
      `
      : "";

  if (ui.studentTab === "print") {
    container.innerHTML = `${heroHtml}${renderPrintDeskHtml(state, ui)}`;
    bindStudentPrintEvents(container, state, ui, actions);
  } else {
    container.innerHTML = `${heroHtml}${renderStockSectionHtml(state, ui, inventory, pickupOrders)}${floatingCartHtml}`;
    bindStudentStockEvents(container, state, ui, actions);
  }

  container.querySelectorAll("[data-student-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.setStudentTab(btn.getAttribute("data-student-tab"));
    });
  });
}

function renderStoreItemCardHtml(item, ui) {
  const isOut = item.status === "Out of Stock" || item.stock <= 0;
  const inBasket = ui.basket.find((b) => b.id === item.id);
  const isRequested = ui.requestedRestockIds.includes(item.id);
  const stockPct = Math.min(100, Math.round((item.stock / 35) * 100));
  const stockBarColor =
    item.status === "In Stock"
      ? "var(--sage-ink)"
      : item.status === "Low Stock"
      ? "var(--butter-ink)"
      : "var(--apricot-ink)";

  const rightActionHtml = isOut
    ? `
      <button
        type="button"
        class="btn btn-sm btn-apricot"
        data-request-restock="${escapeHtml(item.id)}"
        ${isRequested ? "disabled" : ""}
      >
        ${isRequested ? "Restock Noted" : "Request Restock"}
      </button>
    `
    : inBasket
    ? `
      <div class="qty-stepper">
        <button type="button" data-basket-dec="${escapeHtml(item.id)}" aria-label="Decrease quantity">−</button>
        <span class="tabular">${inBasket.qty}</span>
        <button type="button" data-basket-inc="${escapeHtml(item.id)}" aria-label="Increase quantity">+</button>
      </div>
    `
    : `
      <button
        type="button"
        class="circle-add-btn"
        data-add-basket="${escapeHtml(item.id)}"
        title="Add to pickup list"
        aria-label="Add ${escapeHtml(item.name)} to pickup list"
      >+</button>
    `;

  const etaBadge =
    item.status === "In Stock"
      ? `<span class="text-xs text-muted">${escapeHtml(item.restock_eta)}</span>`
      : `<span class="eta-tag">${escapeHtml(item.restock_eta)}</span>`;

  const cardToneClass =
    item.status === "In Stock"
      ? "is-in-stock"
      : item.status === "Low Stock"
      ? "is-low-stock"
      : "is-out-stock";

  return `
    <article class="store-item-card ${cardToneClass}">
      <div class="store-item-left">
        ${itemIllustrationSvg(item)}
        <div class="item-name-cell" style="min-width:0;">
          <span class="item-title">${escapeHtml(item.name)}</span>
          <div class="row-wrap" style="gap:8px; margin-top:2px;">
            <span class="pill ${statusPillClass(item.status)}" style="padding:2px 8px; font-size:0.72rem;">
              <span class="pill-dot"></span>${escapeHtml(item.status)} · <span class="tabular">${item.stock} left</span>
            </span>
            <div class="stock-mini-track" aria-hidden="true">
              <div class="stock-mini-fill" style="width:${stockPct}%; background:${stockBarColor};"></div>
            </div>
            ${etaBadge}
          </div>
        </div>
      </div>

      <div class="store-item-right">
        <span class="store-price">${escapeHtml(formatINR(item.price))}</span>
        ${rightActionHtml}
      </div>
    </article>
  `;
}

function renderStockSectionHtml(state, ui, inventory, pickupOrders) {
  const query = ui.searchQuery.trim().toLowerCase();
  const filtered = inventory.filter((item) => {
    const matchCategory = ui.category === "All" || item.category === ui.category;
    const matchStockOnly = !ui.onlyInStock || item.status !== "Out of Stock";
    const matchSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.sku.toLowerCase().includes(query);
    return matchCategory && matchStockOnly && matchSearch;
  });

  const categoryChips = CATEGORIES.map(
    (cat) => `
      <button
        type="button"
        class="filter-chip ${ui.category === cat ? "is-active" : ""}"
        data-category="${escapeHtml(cat)}"
      >
        ${escapeHtml(cat)}
      </button>
    `
  ).join("");

  // Group filtered items by category so the Store feed reads cleanly like PrintPod
  const categoryOrder = CATEGORIES.slice(1);
  let storeFeedHtml = "";
  if (filtered.length === 0) {
    storeFeedHtml = `
      <div class="empty-state stack-sm">
        <p>No stationery or tuck item matched <strong>"${escapeHtml(ui.searchQuery)}"</strong>.</p>
        ${
          query.length >= 2
            ? `<div>
                <button type="button" class="btn btn-sm btn-apricot" id="log-search-miss-btn">
                  Notify Shop Owner: "Need ${escapeHtml(ui.searchQuery.trim())}"
                </button>
              </div>`
            : ""
        }
      </div>
    `;
  } else {
    storeFeedHtml = categoryOrder
      .map((cat) => {
        const itemsInCat = filtered.filter((i) => i.category === cat);
        if (itemsInCat.length === 0) return "";
        return `
          <div>
            <div class="store-feed-header">
              <span class="store-section-title">${escapeHtml(cat)}</span>
              <span class="text-xs text-muted tabular">${itemsInCat.length} item${itemsInCat.length === 1 ? "" : "s"}</span>
            </div>
            <div class="store-card-list">
              ${itemsInCat.map((item) => renderStoreItemCardHtml(item, ui)).join("")}
            </div>
          </div>
        `;
      })
      .join("");
  }

  // Basket Panel
  const basketRows = ui.basket.map((entry) => {
    const item = inventory.find((i) => i.id === entry.id);
    if (!item) return "";
    const lineTotal = item.price * entry.qty;
    return `
      <div class="basket-item">
        <div class="item-name-cell" style="min-width:0; flex:1;">
          <span class="item-title" style="font-size:0.84rem;">${escapeHtml(item.name)}</span>
          <span class="item-meta tabular">${escapeHtml(formatINR(item.price))} × ${entry.qty} = ${escapeHtml(formatINR(lineTotal))}</span>
        </div>
        <div class="qty-stepper">
          <button type="button" data-basket-dec="${escapeHtml(item.id)}" aria-label="Decrease quantity">−</button>
          <span class="tabular">${entry.qty}</span>
          <button type="button" data-basket-inc="${escapeHtml(item.id)}" aria-label="Increase quantity">+</button>
        </div>
      </div>
    `;
  });

  const basketSubtotal = ui.basket.reduce((sum, entry) => {
    const item = inventory.find((i) => i.id === entry.id);
    return sum + (item ? item.price * entry.qty : 0);
  }, 0);

  const recentPickupsHtml = pickupOrders.slice(0, 3).map((ord) => {
    const itemsSummary = ord.items.map((i) => `${i.qty}× ${i.name.split("(")[0].trim()}`).join(", ");
    return `
      <div class="ticket-card" style="padding:10px 12px;">
        <div class="row-between">
          <strong class="tabular">${escapeHtml(ord.id)}</strong>
          <span class="pill pill-sage">${escapeHtml(ord.payment_method)}</span>
        </div>
        <div class="text-xs" style="margin-top:4px;">${escapeHtml(ord.student_name)} · <span class="tabular">${escapeHtml(formatINR(ord.total_inr))}</span></div>
        <div class="text-xs" style="opacity:0.85; margin-top:2px;">${escapeHtml(itemsSummary)}</div>
      </div>
    `;
  });

  return `
    <div class="student-layout" style="padding-bottom:64px;">
      <section class="card" aria-label="Live Stationery and Tuck Stock">
        <div class="card-header">
          <div>
            <h2 class="card-title">Stationery &amp; Tuck Stock</h2>
            <p class="card-subtitle">Notebooks, sheets, pens, files, badminton shuttlecocks &amp; bed study tables — live stock &amp; ETAs.</p>
          </div>
          <label class="row-wrap text-xs" style="cursor:pointer;">
            <input type="checkbox" id="only-in-stock-toggle" ${ui.onlyInStock ? "checked" : ""} />
            Hide Out of Stock
          </label>
        </div>

        <div class="card-body stack-sm" style="border-bottom:1px solid var(--border-hairline); background-color:var(--bg-surface-alt);">
          <div class="search-row">
            <input
              type="search"
              class="input"
              id="stock-search-input"
              placeholder="Search notebooks, Trimax, shuttlecock, bed study table, desk lamp..."
              value="${escapeHtml(ui.searchQuery)}"
            />
            ${
              ui.searchQuery
                ? `<button type="button" class="btn btn-sm" id="clear-search-btn">Clear</button>`
                : ""
            }
          </div>
          <div class="filter-bar">${categoryChips}</div>
        </div>

        <div class="card-body" style="padding-top:6px;">
          ${storeFeedHtml}
        </div>
      </section>

      <aside class="stack-md" id="pickup-basket-panel" aria-label="Pre-order pickup basket">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Pre-Order Pickup List</h2>
              <p class="card-subtitle">Reserve items to skip counter queue</p>
            </div>
            <span class="pill pill-sky tabular">${ui.basket.reduce((s, b) => s + b.qty, 0)} items</span>
          </div>
          <div class="card-body">
            <div class="pastel-card pastel-slate stack-sm">
              ${
                ui.basket.length === 0
                  ? `<div class="empty-state" style="padding:14px 8px; color:var(--sky-ink);">Tap <strong>+</strong> on any available item to build a pickup order.</div>`
                  : `
                    <div class="stack-xs">${basketRows.join("")}</div>
                    <div class="field-group" style="margin-top:6px;">
                      <label class="field-label" for="pickup-student-name">Student Name / Roll</label>
                      <input
                        type="text"
                        class="input"
                        id="pickup-student-name"
                        placeholder="e.g., Riya Sharma (CSE-2A)"
                        value="${escapeHtml(ui.studentName)}"
                      />
                    </div>
                    <div class="summary-row summary-total">
                      <span>Total Payable</span>
                      <span class="tabular">${escapeHtml(formatINR(basketSubtotal))}</span>
                    </div>
                    <div class="stack-xs">
                      <button type="button" class="btn btn-ink" id="pickup-upi-btn">
                        Pay via UPI &amp; Get Token
                      </button>
                      <button type="button" class="btn" id="pickup-counter-btn">
                        Reserve &amp; Pay at Counter
                      </button>
                    </div>
                  `
              }
              ${
                ui.pickupFeedback
                  ? `<div class="notice notice-sage text-xs">${escapeHtml(ui.pickupFeedback)}</div>`
                  : ""
              }
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h3 class="card-title" style="font-size:1.15rem;">Recent Pickup Tokens</h3>
          </div>
          <div class="card-body">
            <div class="pastel-card pastel-olive stack-xs">
              ${recentPickupsHtml.length ? recentPickupsHtml.join("") : `<p class="text-xs text-secondary">No pickup tokens yet.</p>`}
            </div>
          </div>
        </section>
      </aside>
    </div>
  `;
}

function renderPrintDeskHtml(state, ui) {
  const { print_jobs: printJobs, settings } = state;
  const pf = ui.printForm;
  const quote = computePrintQuote(pf.mode, pf.pages, pf.copies, pf.sides, pf.customType);
  const isCustom = pf.mode === "staff_custom";
  const bridgeOnline = Boolean(settings.print_bridge_online);

  const jobsCardsHtml = printJobs
    .slice(0, 8)
    .map((job) => {
      const isLockedUnpaid = job.status === "Locked - Unpaid";
      const isStaff = job.route === "staff_counter" || job.status === "Routed to Staff" || job.status === "Staff Printed & Ready";
      const pinDisplay = isStaff
        ? `<span class="pill pill-butter">Staff Desk</span>`
        : isLockedUnpaid
        ? `<span class="pin-box pin-locked">PIN LOCKED</span>`
        : `<span class="pin-box">${escapeHtml(job.pin)}</span>`;

      const payUnlockBtn = isLockedUnpaid
        ? `<button type="button" class="btn btn-sm btn-apricot" data-pay-job="${escapeHtml(job.id)}">Pay UPI (${escapeHtml(formatINR(job.amount_inr))}) to Unlock PIN</button>`
        : "";

      const ticketClass = isStaff
        ? "is-staff"
        : isLockedUnpaid
        ? "is-locked"
        : job.status === "Auto-Printed A4"
        ? "is-printed"
        : "";

      return `
        <div class="card-paper ticket-perforated ${ticketClass}" style="padding:12px 14px;">
          <div class="row-between">
            <div class="row-wrap">
              <strong class="tabular">${escapeHtml(job.token)}</strong>
              <span class="pill ${statusPillClass(job.status)}"><span class="pill-dot"></span>${escapeHtml(job.status)}</span>
            </div>
            ${pinDisplay}
          </div>
          <div style="margin-top:6px; font-weight:600; font-size:0.86rem;">
            ${escapeHtml(job.file_name)}
          </div>
          <div class="text-xs text-secondary" style="margin-top:2px;">
            ${escapeHtml(job.format_label)} · ${job.sides === "double" ? "Double-sided" : "Single-sided"} ·
            <span class="tabular">${job.pages}p × ${job.copies}</span> ·
            <strong class="tabular">${escapeHtml(formatINR(job.amount_inr))}</strong>
          </div>
          <div class="row-between" style="margin-top:6px;">
            <span class="text-xs text-muted">${escapeHtml(job.student_name)} · ${escapeHtml(job.notes)}</span>
            ${payUnlockBtn}
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="print-desk-layout">
      <section class="card" aria-label="A4 Self-Print & Custom Routing Form">
        <div class="card-header">
          <div>
            <h2 class="card-title">A4 Self-Print Desk</h2>
            <p class="card-subtitle">Upload a PDF or enter page count for instant A4 B&amp;W / Color self-print pricing.</p>
          </div>
          <span class="pill ${bridgeOnline ? "pill-sage" : "pill-apricot"}">
            <span class="pill-dot"></span>
            ${bridgeOnline ? "Bridge Ready" : "Bridge Offline"}
          </span>
        </div>

        <div class="card-body stack-md">
          <div class="notice notice-butter">
            <div>
              <strong>Self-Print vs. Staff Routing Rule:</strong>
              Only standard <strong>A4 B&amp;W</strong> and <strong>A4 Color</strong> jobs (up to 60 total pages) release automatically via a <strong>4-digit PIN</strong> at the counter PC.
              <strong>Non-A4 (A3/Legal), spiral/thermal binding, chart/poster, or bulk custom prints</strong> are routed to tuck shop staff rather than auto-print.
            </div>
          </div>

          <div>
            <input type="file" id="pdf-file-input" accept=".pdf,application/pdf" style="display:none;" />
            <div class="dropzone" id="pdf-dropzone" tabindex="0" role="button" aria-label="Upload PDF file">
              <div style="margin-bottom:6px;" aria-hidden="true">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                  <rect x="6" y="3" width="18" height="24" rx="2.5" fill="#FAF7F2" stroke="#28527A" stroke-width="1.5"/>
                  <path d="M18 3V9H24" fill="#E6EFF8" stroke="#28527A" stroke-width="1.5" stroke-linejoin="round"/>
                  <path d="M10.5 14H19.5M10.5 18H17" stroke="#2B6E4E" stroke-width="1.4" stroke-linecap="round"/>
                  <circle cx="24" cy="24" r="6.5" fill="#E6EFF8" stroke="#28527A" stroke-width="1.4"/>
                  <path d="M24 26.5V21.5M21.8 23.6L24 21.3L26.2 23.6" stroke="#28527A" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <div style="font-weight:600; font-size:0.9rem;">
                ${
                  pf.fileName
                    ? `Selected: <span class="tabular">${escapeHtml(pf.fileName)}</span>`
                    : "Drop a PDF file here or click to browse"
                }
              </div>
              <div class="text-xs text-muted" style="margin-top:4px;">
                ${
                  pf.pdfNotice
                    ? escapeHtml(pf.pdfNotice)
                    : "Python backend reads PDF page count automatically, or adjust pages manually below."
                }
              </div>
            </div>
          </div>

          <div class="field-group">
            <span class="field-label">1. Choose Print Type</span>
            <div class="mode-grid">
              <button
                type="button"
                class="mode-option ${pf.mode === "a4_bw" ? "is-selected-sage" : ""}"
                data-print-mode="a4_bw"
              >
                <div class="mode-option-head">
                  ${printModeIconSvg("a4_bw")}
                  <div>
                    <strong style="font-size:0.9rem; display:block;">Normal A4 B&amp;W (Self-Print)</strong>
                    <span class="text-xs tabular">₹2/pg single · ₹1.50/pg double · 4-digit PIN</span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                class="mode-option ${pf.mode === "a4_color" ? "is-selected-apricot" : ""}"
                data-print-mode="a4_color"
              >
                <div class="mode-option-head">
                  ${printModeIconSvg("a4_color")}
                  <div>
                    <strong style="font-size:0.9rem; display:block;">A4 Color (Self-Print)</strong>
                    <span class="text-xs tabular">₹8/pg single · ₹7/pg double · 4-digit PIN</span>
                  </div>
                </div>
              </button>
            </div>
            <button
              type="button"
              class="mode-option ${pf.mode === "staff_custom" ? "is-selected-butter" : ""}"
              data-print-mode="staff_custom"
              style="margin-top:4px;"
            >
              <div class="mode-option-head">
                ${printModeIconSvg("staff_custom")}
                <div>
                  <strong style="font-size:0.88rem; display:block;">Non-A4 / Binding / Chart / Bulk Custom Print (Staff-Routed)</strong>
                  <span class="text-xs">Routed to Tuck Shop Staff desk — excluded from self-print PC bridge</span>
                </div>
              </div>
            </button>
          </div>

          ${
            isCustom
              ? `
                <div class="field-group">
                  <label class="field-label" for="custom-print-type">Custom / Staff Print Specification</label>
                  <select class="select" id="custom-print-type">
                    <option value="spiral_binding" ${pf.customType === "spiral_binding" ? "selected" : ""}>Spiral Binding + A4 Print (₹2/pg single · ₹1.50/pg double + ₹35 bind)</option>
                    <option value="a3_poster" ${pf.customType === "a3_poster" ? "selected" : ""}>A3 Chart / Poster Color (₹30/sheet)</option>
                    <option value="legal_sheet" ${pf.customType === "legal_sheet" ? "selected" : ""}>Legal / Bond Paper Print (₹5/pg single · ₹4/pg double + ₹10)</option>
                    <option value="bulk_custom" ${pf.customType === "bulk_custom" ? "selected" : ""}>Bulk Print (&gt;60 pages) / Thermal Bind (₹1.50/pg single · ₹1.25/pg double + ₹45)</option>
                  </select>
                </div>
              `
              : ""
          }

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="print-pages-input">Pages in Document</label>
              <input type="number" min="1" max="500" class="input tabular" id="print-pages-input" value="${pf.pages}" />
            </div>
            <div class="field-group">
              <label class="field-label" for="print-copies-input">Copies</label>
              <input type="number" min="1" max="50" class="input tabular" id="print-copies-input" value="${pf.copies}" />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="print-sides-select">Sidedness</label>
              <select class="select" id="print-sides-select" ${pf.mode === "staff_custom" && pf.customType === "a3_poster" ? "disabled" : ""}>
                <option value="single" ${pf.sides === "single" ? "selected" : ""}>Single-sided (1 page / sheet)</option>
                <option value="double" ${pf.sides === "double" ? "selected" : ""}>Double-sided (Front &amp; Back)</option>
              </select>
              ${sidednessDiagramSvg(pf.sides)}
            </div>
            <div class="field-group">
              <label class="field-label" for="print-student-input">Student Name / Roll</label>
              <input
                type="text"
                class="input"
                id="print-student-input"
                placeholder="e.g., Arjun Patel (CSE-3A)"
                value="${escapeHtml(ui.studentName)}"
              />
            </div>
          </div>

          ${
            !pf.fileName
              ? `
                <div class="field-group">
                  <label class="field-label" for="print-doc-label">Document Title (if simulating without PDF)</label>
                  <input
                    type="text"
                    class="input"
                    id="print-doc-label"
                    placeholder="e.g., OS_Assignment_2.pdf"
                    value="${escapeHtml(pf.manualTitle)}"
                  />
                </div>
              `
              : ""
          }

          <div class="price-quote-box" id="print-quote-summary">
            <div>
              <div class="text-xs text-muted">${escapeHtml(quote.formatLabel)} · <span class="tabular">${quote.totalImpressions} total pages × ${escapeHtml(formatINR(quote.unitRate))}/pg (${pf.sides === "double" ? "Double-sided" : "Single-sided"})${quote.finishingFee > 0 ? ` + ${escapeHtml(formatINR(quote.finishingFee))} finish` : ""}</span></div>
              <div class="text-xs" style="margin-top:2px; color:${quote.autoEligible ? "var(--sage-ink)" : "var(--butter-ink)"}; font-weight:600;">
                ${escapeHtml(quote.reason)}
              </div>
            </div>
            <div style="text-align:right;">
              <div class="text-xs text-muted">Estimated Total</div>
              <div class="tabular" style="font-size:1.35rem; font-weight:700;">${escapeHtml(formatINR(quote.amountInr))}</div>
            </div>
          </div>

          <div class="row-wrap" id="print-submit-actions">
            ${
              quote.route === "self_print"
                ? `
                  <button type="button" class="btn btn-sage" id="submit-print-upi-btn">
                    Pay ${escapeHtml(formatINR(quote.amountInr))} via UPI &amp; Unlock 4-Digit PIN
                  </button>
                  <button type="button" class="btn" id="submit-print-unpaid-btn">
                    Save Unpaid (PIN Locked)
                  </button>
                `
                : `
                  <button type="button" class="btn btn-butter" id="submit-staff-print-btn">
                    Route Job to Tuck Shop Staff (${escapeHtml(formatINR(quote.amountInr))})
                  </button>
                `
            }
          </div>

          ${
            ui.printFeedback
              ? `<div class="notice notice-sky text-xs">${escapeHtml(ui.printFeedback)}</div>`
              : ""
          }
        </div>
      </section>

      <aside class="card" aria-label="Student Print Tokens and PINs">
        <div class="card-header">
          <div>
            <h2 class="card-title">Active Print Jobs &amp; Release PINs</h2>
            <p class="card-subtitle">Paid A4 jobs unlock a 4-digit PIN; unpaid jobs remain locked.</p>
          </div>
          <span class="pill pill-sky tabular">${printJobs.length} jobs</span>
        </div>
        <div class="card-body stack-sm">
          ${jobsCardsHtml || `<div class="empty-state">No print jobs submitted yet.</div>`}
        </div>
      </aside>
    </div>
  `;
}

function bindStudentStockEvents(container, state, ui, actions) {
  const searchInput = container.querySelector("#stock-search-input");
  searchInput?.addEventListener("input", (e) => {
    actions.setSearchQuery(e.target.value);
  });

  container.querySelector("#clear-search-btn")?.addEventListener("click", () => {
    actions.setSearchQuery("");
  });

  container.querySelector("#only-in-stock-toggle")?.addEventListener("change", (e) => {
    actions.setOnlyInStock(e.target.checked);
  });

  container.querySelectorAll("[data-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.setCategory(btn.getAttribute("data-category"));
    });
  });

  container.querySelectorAll("[data-add-basket]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.addToBasket(btn.getAttribute("data-add-basket"));
    });
  });

  container.querySelectorAll("[data-request-restock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.requestRestock(btn.getAttribute("data-request-restock"));
    });
  });

  container.querySelector("#log-search-miss-btn")?.addEventListener("click", () => {
    actions.recordSearchMiss(ui.searchQuery);
  });

  container.querySelectorAll("[data-basket-inc]").forEach((btn) => {
    btn.addEventListener("click", () => actions.updateBasketQty(btn.getAttribute("data-basket-inc"), 1));
  });

  container.querySelectorAll("[data-basket-dec]").forEach((btn) => {
    btn.addEventListener("click", () => actions.updateBasketQty(btn.getAttribute("data-basket-dec"), -1));
  });

  container.querySelector("#pickup-student-name")?.addEventListener("input", (e) => {
    actions.setStudentName(e.target.value, false);
  });

  container.querySelector("#pickup-upi-btn")?.addEventListener("click", () => {
    actions.checkoutPickup("upi");
  });

  container.querySelector("#pickup-counter-btn")?.addEventListener("click", () => {
    actions.checkoutPickup("counter");
  });

  container.querySelector("#floating-view-cart-btn")?.addEventListener("click", () => {
    const panel = container.querySelector("#pickup-basket-panel");
    panel?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function bindStudentPrintEvents(container, state, ui, actions) {
  const fileInput = container.querySelector("#pdf-file-input");
  const dropzone = container.querySelector("#pdf-dropzone");

  dropzone?.addEventListener("click", () => fileInput?.click());
  dropzone?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput?.click();
    }
  });
  dropzone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone?.addEventListener("dragleave", () => {
    dropzone.classList.remove("is-dragover");
  });
  dropzone?.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) actions.uploadPdf(file);
  });

  fileInput?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) actions.uploadPdf(file);
  });

  container.querySelectorAll("[data-print-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.updatePrintForm({ mode: btn.getAttribute("data-print-mode") });
    });
  });

  container.querySelector("#custom-print-type")?.addEventListener("change", (e) => {
    actions.updatePrintForm({ customType: e.target.value });
  });

  const refreshQuoteBoxInPlace = () => {
    const pf = ui.printForm;
    const q = computePrintQuote(pf.mode, pf.pages, pf.copies, pf.sides, pf.customType);
    const quoteBox = container.querySelector("#print-quote-summary");
    const actionsRow = container.querySelector("#print-submit-actions");
    if (quoteBox) {
      quoteBox.innerHTML = `
        <div>
          <div class="text-xs text-muted">${escapeHtml(q.formatLabel)} · <span class="tabular">${q.totalImpressions} total pages × ${escapeHtml(formatINR(q.unitRate))}/pg (${pf.sides === "double" ? "Double-sided" : "Single-sided"})${q.finishingFee > 0 ? ` + ${escapeHtml(formatINR(q.finishingFee))} finish` : ""}</span></div>
          <div class="text-xs" style="margin-top:2px; color:${q.autoEligible ? "var(--sage-ink)" : "var(--butter-ink)"}; font-weight:600;">
            ${escapeHtml(q.reason)}
          </div>
        </div>
        <div style="text-align:right;">
          <div class="text-xs text-muted">Estimated Total</div>
          <div class="tabular" style="font-size:1.35rem; font-weight:700;">${escapeHtml(formatINR(q.amountInr))}</div>
        </div>
      `;
    }
    if (actionsRow) {
      actionsRow.innerHTML =
        q.route === "self_print"
          ? `
            <button type="button" class="btn btn-sage" id="submit-print-upi-btn">
              Pay ${escapeHtml(formatINR(q.amountInr))} via UPI &amp; Unlock 4-Digit PIN
            </button>
            <button type="button" class="btn" id="submit-print-unpaid-btn">
              Save Unpaid (PIN Locked)
            </button>
          `
          : `
            <button type="button" class="btn btn-butter" id="submit-staff-print-btn">
              Route Job to Tuck Shop Staff (${escapeHtml(formatINR(q.amountInr))})
            </button>
          `;
      actionsRow.querySelector("#submit-print-upi-btn")?.addEventListener("click", () => {
        actions.submitPrintJob({ payViaModal: true });
      });
      actionsRow.querySelector("#submit-print-unpaid-btn")?.addEventListener("click", () => {
        actions.submitPrintJob({ payNow: false });
      });
      actionsRow.querySelector("#submit-staff-print-btn")?.addEventListener("click", () => {
        actions.submitPrintJob({ payViaModal: true });
      });
    }
  };

  const pagesEl = container.querySelector("#print-pages-input");
  pagesEl?.addEventListener("input", (e) => {
    const raw = e.target.value;
    if (raw === "") return;
    ui.printForm.pages = Math.max(1, Math.min(Number(raw) || 1, 500));
    refreshQuoteBoxInPlace();
  });
  pagesEl?.addEventListener("blur", (e) => {
    const clamped = Math.max(1, Math.min(Number(e.target.value) || 1, 500));
    ui.printForm.pages = clamped;
    e.target.value = String(clamped);
    refreshQuoteBoxInPlace();
  });

  const copiesEl = container.querySelector("#print-copies-input");
  copiesEl?.addEventListener("input", (e) => {
    const raw = e.target.value;
    if (raw === "") return;
    ui.printForm.copies = Math.max(1, Math.min(Number(raw) || 1, 50));
    refreshQuoteBoxInPlace();
  });
  copiesEl?.addEventListener("blur", (e) => {
    const clamped = Math.max(1, Math.min(Number(e.target.value) || 1, 50));
    ui.printForm.copies = clamped;
    e.target.value = String(clamped);
    refreshQuoteBoxInPlace();
  });

  container.querySelector("#print-sides-select")?.addEventListener("change", (e) => {
    actions.updatePrintForm({ sides: e.target.value });
  });

  container.querySelector("#print-student-input")?.addEventListener("input", (e) => {
    actions.setStudentName(e.target.value, false);
  });

  container.querySelector("#print-doc-label")?.addEventListener("input", (e) => {
    ui.printForm.manualTitle = e.target.value;
  });

  container.querySelector("#submit-print-upi-btn")?.addEventListener("click", () => {
    actions.submitPrintJob({ payViaModal: true });
  });

  container.querySelector("#submit-print-unpaid-btn")?.addEventListener("click", () => {
    actions.submitPrintJob({ payNow: false });
  });

  container.querySelector("#submit-staff-print-btn")?.addEventListener("click", () => {
    actions.submitPrintJob({ payViaModal: true });
  });

  container.querySelectorAll("[data-pay-job]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.openPayJobModal(btn.getAttribute("data-pay-job"));
    });
  });
}
