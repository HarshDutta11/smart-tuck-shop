import { escapeHtml, formatINR, statusPillClass } from "./format.js";
import { busyWindowsChartSvg, clayKpiIconSvg, inventoryHealthBarSvg } from "./graphics.js";

const QUEUE_FILTERS = [
  "All",
  "Paid - Ready for PIN",
  "Locked - Unpaid",
  "Auto-Printed A4",
  "Routed to Staff",
];

const ETA_PRESETS = [
  "Stocked today",
  "Restocking Today, 3:00 PM",
  "Restocking Today, 4:30 PM",
  "Restocking Tomorrow, 10:00 AM",
  "Restocking Mon, 9:00 AM",
];

export function renderOwnerDashboard(container, state, ui, actions) {
  const {
    settings,
    print_jobs: printJobs,
    inventory,
    search_misses: searchMisses,
    busy_windows: busyWindows,
  } = state;

  const bridgeOnline = Boolean(settings.print_bridge_online);
  const queueFilter = ui.ownerQueueFilter || "All";
  const filteredJobs =
    queueFilter === "All"
      ? printJobs
      : printJobs.filter((j) => j.status === queueFilter);

  const queueFilterChips = QUEUE_FILTERS.map((f) => {
    const count = f === "All" ? printJobs.length : printJobs.filter((j) => j.status === f).length;
    return `
      <button
        type="button"
        class="filter-chip ${queueFilter === f ? "is-active" : ""}"
        data-queue-filter="${escapeHtml(f)}"
      >
        ${escapeHtml(f)} (<span class="tabular">${count}</span>)
      </button>
    `;
  }).join("");

  const queueRowsHtml = filteredJobs.length
    ? filteredJobs
        .map((job) => {
          const pinText =
            job.route === "staff_counter"
              ? "Staff"
              : job.status === "Locked - Unpaid"
              ? `${job.pin} (Locked)`
              : job.pin;

          let actionHtml = `<span class="text-xs text-muted">Done</span>`;
          if (job.status === "Locked - Unpaid") {
            actionHtml = `<button type="button" class="btn btn-sm btn-sage" data-owner-pay="${escapeHtml(job.id)}">Mark UPI Paid</button>`;
          } else if (job.status === "Paid - Ready for PIN") {
            actionHtml = `<span class="text-xs text-secondary">Awaiting Counter PIN</span>`;
          } else if (job.status === "Routed to Staff") {
            actionHtml = `<button type="button" class="btn btn-sm btn-butter" data-complete-staff="${escapeHtml(job.id)}">Mark Staff Printed</button>`;
          }

          return `
            <tr>
              <td>
                <div class="item-name-cell">
                  <span class="item-title tabular">${escapeHtml(job.token)}</span>
                  <span class="item-meta">PIN: <span class="tabular">${escapeHtml(pinText)}</span></span>
                </div>
              </td>
              <td>
                <div class="item-name-cell">
                  <span class="item-title">${escapeHtml(job.file_name)}</span>
                  <span class="item-meta">${escapeHtml(job.student_name)}</span>
                </div>
              </td>
              <td>
                <span class="text-xs" style="font-weight:600;">${escapeHtml(job.format_label)}</span>
                <div class="text-xs text-muted">${job.sides === "double" ? "Double" : "Single"}</div>
              </td>
              <td class="tabular">${job.pages} × ${job.copies}</td>
              <td class="tabular" style="font-weight:600;">${escapeHtml(formatINR(job.amount_inr))}</td>
              <td>
                <span class="pill ${statusPillClass(job.status)}">
                  <span class="pill-dot"></span>${escapeHtml(job.status)}
                </span>
              </td>
              <td style="text-align:right;">${actionHtml}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="7"><div class="empty-state">No print jobs in "${escapeHtml(queueFilter)}".</div></td></tr>`;

  // Inventory rows
  const invFilter = (ui.ownerInvSearch || "").trim().toLowerCase();
  const visibleInv = inventory.filter(
    (item) =>
      !invFilter ||
      item.name.toLowerCase().includes(invFilter) ||
      item.category.toLowerCase().includes(invFilter)
  );

  const inventoryRowsHtml = visibleInv
    .map((item) => {
      const presetOptions = ETA_PRESETS.includes(item.restock_eta)
        ? ETA_PRESETS
        : [item.restock_eta, ...ETA_PRESETS];

      return `
        <tr data-inv-row="${escapeHtml(item.id)}">
          <td>
            <div class="item-name-cell">
              <span class="item-title">${escapeHtml(item.name)}</span>
              <span class="item-meta">${escapeHtml(item.category)} · <span class="tabular">${escapeHtml(item.sku)}</span> · Stock: <strong class="tabular">${item.stock}</strong></span>
            </div>
          </td>
          <td>
            <div class="row-wrap" style="gap:4px; flex-wrap:nowrap;">
              <span class="text-xs text-muted">₹</span>
              <input
                type="number"
                min="1"
                step="1"
                class="input input-inline tabular"
                style="width:70px;"
                value="${item.price}"
                data-inv-price="${escapeHtml(item.id)}"
                aria-label="Price for ${escapeHtml(item.name)}"
              />
              <button type="button" class="btn btn-sm" data-save-price="${escapeHtml(item.id)}">Save</button>
            </div>
          </td>
          <td>
            <div class="row-wrap" style="gap:4px;">
              <button
                type="button"
                class="btn btn-sm ${item.status === "In Stock" ? "btn-sage" : ""}"
                data-set-status="${escapeHtml(item.id)}"
                data-status-val="In Stock"
              >In Stock</button>
              <button
                type="button"
                class="btn btn-sm ${item.status === "Low Stock" ? "btn-butter" : ""}"
                data-set-status="${escapeHtml(item.id)}"
                data-status-val="Low Stock"
              >Low</button>
              <button
                type="button"
                class="btn btn-sm ${item.status === "Out of Stock" ? "btn-apricot" : ""}"
                data-set-status="${escapeHtml(item.id)}"
                data-status-val="Out of Stock"
              >Out</button>
            </div>
          </td>
          <td>
            <div class="row-wrap" style="gap:4px; flex-wrap:nowrap;">
              <select class="select input-inline" style="min-width:185px;" data-inv-eta-select="${escapeHtml(item.id)}">
                ${presetOptions
                  .map(
                    (eta) =>
                      `<option value="${escapeHtml(eta)}" ${eta === item.restock_eta ? "selected" : ""}>${escapeHtml(eta)}</option>`
                  )
                  .join("")}
              </select>
            </div>
          </td>
          <td style="text-align:right;">
            <span class="tabular text-xs text-muted">${item.restock_requests} reqs</span>
          </td>
        </tr>
      `;
    })
    .join("");

  // Insights Panel 1: Top Demand Items
  const topDemand = [...inventory]
    .sort((a, b) => b.demand_score - a.demand_score)
    .slice(0, 5);
  const maxDemand = Math.max(...topDemand.map((i) => i.demand_score), 1);

  const highDemandHtml = topDemand
    .map((item) => {
      const pct = Math.round((item.demand_score / maxDemand) * 100);
      return `
        <div class="meter-row">
          <div class="meter-label-row">
            <span style="font-weight:600;">${escapeHtml(item.name.split("(")[0].trim())}</span>
            <span class="tabular text-xs">${item.demand_score} orders · ${item.stock} left</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill-sage" style="width:${pct}%;"></div>
          </div>
        </div>
      `;
    })
    .join("");

  // Insights Panel 2: Out-of-Stock Search & Restock Requests
  const maxMiss = Math.max(...searchMisses.map((m) => m.count), 1);
  const searchMissHtml = searchMisses.slice(0, 5)
    .map((miss) => {
      const pct = Math.round((miss.count / maxMiss) * 100);
      return `
        <div class="meter-row">
          <div class="meter-label-row">
            <span style="font-weight:600;">${escapeHtml(miss.term)}</span>
            <span class="tabular text-xs" style="color:var(--apricot-ink);">${miss.count} requests · ${escapeHtml(miss.last_seen)}</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill-apricot" style="width:${pct}%;"></div>
          </div>
        </div>
      `;
    })
    .join("");

  // Insights Panel 3: Busy Print & Pickup Windows
  const busyWindowsHtml = busyWindows
    .map((win) => {
      return `
        <div class="meter-row">
          <div class="meter-label-row">
            <span style="font-weight:600;">${escapeHtml(win.slot)}</span>
            <span class="tabular text-xs" style="color:var(--sky-ink);">${win.print_jobs} prints · ${win.pickups} pickups</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill-sky" style="width:${win.intensity}%;"></div>
          </div>
          <div class="text-xs text-muted">${escapeHtml(win.tip)}</div>
        </div>
      `;
    })
    .join("");

  const totalPaidPrintsInr = printJobs
    .filter((j) => j.paid)
    .reduce((sum, j) => sum + Number(j.amount_inr || 0), 0);
  const readyPins = printJobs.filter((j) => j.status === "Paid - Ready for PIN").length;
  const staffPending = printJobs.filter((j) => j.status === "Routed to Staff").length;
  const stockAlerts = inventory.filter((i) => i.status !== "In Stock").length;

  container.innerHTML = `
    <div class="owner-layout">
      <!-- 0. Framed White Owner Dashboard Header & Solid Pastel KPI Cards -->
      <section class="card" aria-label="Owner Dashboard Overview">
        <div class="card-header">
          <div>
            <h2 class="card-title">Owner Dashboard</h2>
            <p class="card-subtitle">Live print queue, one-click inventory &amp; restock ETA controls, and campus demand insights.</p>
          </div>
          <button
            type="button"
            class="btn btn-sm ${bridgeOnline ? "btn-sage" : "btn-apricot"}"
            id="owner-toggle-bridge-btn"
          >
            ${bridgeOnline ? "PC Print Bridge: Online (Click to Pause)" : "PC Print Bridge: Offline (Click to Enable)"}
          </button>
        </div>
        <div class="card-body">
          <div class="kpi-strip">
            <div class="kpi-tile pastel-olive">
              <div>
                <div class="kpi-value">${escapeHtml(formatINR(totalPaidPrintsInr))}</div>
                <div class="kpi-label">Paid Print Queue Value</div>
              </div>
              ${clayKpiIconSvg("rupee")}
            </div>
            <div class="kpi-tile pastel-slate">
              <div>
                <div class="kpi-value">${readyPins}</div>
                <div class="kpi-label">A4 PINs Waiting at PC</div>
              </div>
              ${clayKpiIconSvg("pin")}
            </div>
            <div class="kpi-tile pastel-butter">
              <div>
                <div class="kpi-value">${staffPending}</div>
                <div class="kpi-label">Staff-Routed Custom Jobs</div>
              </div>
              ${clayKpiIconSvg("staff")}
            </div>
            <div class="kpi-tile pastel-blush">
              <div>
                <div class="kpi-value">${stockAlerts}</div>
                <div class="kpi-label">Low / Out-of-Stock Alerts</div>
              </div>
              ${clayKpiIconSvg("alert")}
            </div>
          </div>
        </div>
      </section>

      <!-- 1. Demand & Timing Insights -->
      <section class="insights-grid" aria-label="Demand and timing insights">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title" style="font-size:1.3rem;">High-Demand Items</h2>
              <p class="card-subtitle">Fastest-moving campus stationery &amp; basics</p>
            </div>
            <span class="pill pill-sage">Stock Ahead</span>
          </div>
          <div class="card-body">
            <div class="pastel-card pastel-olive">
              ${inventoryHealthBarSvg(inventory)}
              ${highDemandHtml}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title" style="font-size:1.3rem;">Out-of-Stock Requests</h2>
              <p class="card-subtitle">Student searches &amp; restock taps to prioritize</p>
            </div>
            <span class="pill pill-apricot">Restock Queue</span>
          </div>
          <div class="card-body">
            <div class="pastel-card pastel-blush">
              ${searchMissHtml}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title" style="font-size:1.3rem;">Busy Print &amp; Pickup Windows</h2>
              <p class="card-subtitle">Peak campus counter traffic by time slot</p>
            </div>
            <span class="pill pill-sky">Schedule</span>
          </div>
          <div class="card-body">
            ${busyWindowsChartSvg(busyWindows)}
            <div class="pastel-card pastel-slate">
              ${busyWindowsHtml}
            </div>
          </div>
        </div>
      </section>

      <!-- 2. Live Print Queue -->
      <section class="card" aria-label="Owner Live Print Queue">
        <div class="card-header">
          <div>
            <h2 class="card-title">Live Print Queue</h2>
            <p class="card-subtitle">Monitor unpaid locks, paid PIN-ready A4 jobs, auto-printed logs, and staff-routed custom jobs.</p>
          </div>
          <span class="pill pill-apricot tabular">${printJobs.length} total jobs</span>
        </div>

        <div class="card-body" style="border-bottom:1px solid var(--border-hairline); background-color:var(--bg-surface-alt);">
          <div class="filter-bar">${queueFilterChips}</div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Token &amp; PIN</th>
                <th>Document &amp; Student</th>
                <th>Format</th>
                <th>Pages</th>
                <th>Amount</th>
                <th>Status</th>
                <th style="text-align:right;">Owner Action</th>
              </tr>
            </thead>
            <tbody>
              ${queueRowsHtml}
            </tbody>
          </table>
        </div>
      </section>

      <!-- 3. One-Click Inventory & Restock Control -->
      <section class="card" aria-label="One-Click Inventory and Restock Control">
        <div class="card-header">
          <div>
            <h2 class="card-title">One-Click Inventory, Price &amp; Restock ETA Control</h2>
            <p class="card-subtitle">Toggle availability, edit ₹ prices, or update restock ETAs — syncs immediately to Student Portal.</p>
          </div>
          <input
            type="search"
            class="input input-inline"
            id="owner-inv-search"
            placeholder="Filter items..."
            value="${escapeHtml(ui.ownerInvSearch || "")}"
            style="min-width:210px;"
          />
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price (₹)</th>
                <th>One-Click Availability</th>
                <th>Restock ETA</th>
                <th style="text-align:right;">Demand</th>
              </tr>
            </thead>
            <tbody>
              ${inventoryRowsHtml}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  container.querySelector("#owner-toggle-bridge-btn")?.addEventListener("click", () => {
    actions.toggleBridge(!bridgeOnline);
  });

  container.querySelectorAll("[data-queue-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.setOwnerQueueFilter(btn.getAttribute("data-queue-filter"));
    });
  });

  container.querySelectorAll("[data-owner-pay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.payPrintJob(btn.getAttribute("data-owner-pay"));
    });
  });

  container.querySelectorAll("[data-complete-staff]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.completeStaffJob(btn.getAttribute("data-complete-staff"));
    });
  });

  container.querySelector("#owner-inv-search")?.addEventListener("input", (e) => {
    actions.setOwnerInvSearch(e.target.value);
  });

  container.querySelectorAll("[data-set-status]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.updateInventoryItem(btn.getAttribute("data-set-status"), {
        status: btn.getAttribute("data-status-val"),
      });
    });
  });

  container.querySelectorAll("[data-save-price]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-save-price");
      const input = container.querySelector(`[data-inv-price="${id}"]`);
      if (input) {
        actions.updateInventoryItem(id, { price: Number(input.value) });
      }
    });
  });

  container.querySelectorAll("[data-inv-eta-select]").forEach((sel) => {
    sel.addEventListener("change", (e) => {
      const id = sel.getAttribute("data-inv-eta-select");
      actions.updateInventoryItem(id, { restock_eta: e.target.value });
    });
  });
}
