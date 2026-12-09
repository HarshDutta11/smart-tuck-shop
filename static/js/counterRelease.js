import { escapeHtml } from "./format.js";
import { bridgePipelineSvg, printerHardwareSvg } from "./graphics.js";

/**
 * Counter PIN Release View — Simulated PC + USB Printer Bridge terminal.
 */
export function renderCounterRelease(container, state, ui, actions) {
  const { settings, print_jobs: printJobs, printer_logs: logs } = state;
  const bridgeOnline = Boolean(settings.print_bridge_online);
  const pin = ui.counterPin || "";

  const readyJobs = printJobs.filter((j) => j.status === "Paid - Ready for PIN");
  const unpaidSample = printJobs.find((j) => j.status === "Locked - Unpaid");

  const slotsHtml = [0, 1, 2, 3]
    .map((idx) => {
      const ch = pin[idx] || "";
      return `<div class="pin-digit-slot ${ch ? "is-filled" : ""}">${ch ? escapeHtml(ch) : "•"}</div>`;
    })
    .join("");

  const quickDemoChips = [
    ...readyJobs.slice(0, 3).map(
      (j) => `
        <button type="button" class="btn btn-sm btn-sky" data-fill-pin="${escapeHtml(j.pin)}">
          Paid PIN <span class="tabular">${escapeHtml(j.pin)}</span> (${escapeHtml(j.format_label)})
        </button>
      `
    ),
    ...(unpaidSample
      ? [
          `<button type="button" class="btn btn-sm btn-apricot" data-fill-pin="${escapeHtml(unpaidSample.pin)}">
             Test Unpaid PIN <span class="tabular">${escapeHtml(unpaidSample.pin)}</span>
           </button>`,
        ]
      : []),
  ].join("");

  const feedbackHtml = ui.counterFeedback
    ? `<div class="notice ${ui.counterFeedback.ok ? "notice-sage" : "notice-apricot"}">
         <div>
           <strong>${ui.counterFeedback.ok ? "Released to Printer:" : "Release Blocked:"}</strong>
           ${escapeHtml(ui.counterFeedback.message)}
         </div>
       </div>`
    : "";

  const logRowsHtml = logs.length
    ? logs
        .map((entry) => {
          const isAuto = entry.routing.includes("Auto-Routed");
          return `
            <tr>
              <td class="tabular text-xs">${escapeHtml(entry.timestamp)}</td>
              <td>
                <div class="item-name-cell">
                  <span class="item-title">${escapeHtml(entry.file_name)}</span>
                  <span class="item-meta tabular">${escapeHtml(entry.token)} · PIN ${escapeHtml(entry.pin)} · ${escapeHtml(entry.pages_summary)}</span>
                </div>
              </td>
              <td>
                <div class="stack-xs">
                  <div>
                    <span class="pill ${isAuto ? "pill-sage" : "pill-butter"}">
                      <span class="pill-dot"></span>${escapeHtml(entry.routing)}
                    </span>
                  </div>
                  <span class="text-xs text-muted">${escapeHtml(entry.printer_name)}</span>
                </div>
              </td>
              <td>
                <span class="pill ${isAuto ? "pill-sky" : "pill-neutral"}">${escapeHtml(entry.outcome)}</span>
              </td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="4"><div class="empty-state">No jobs released to printer yet.</div></td></tr>`;

  container.innerHTML = `
    <div class="counter-layout">
      <!-- Left: Counter PC PIN Terminal -->
      <section class="card" aria-label="4-Digit PIN Release Keypad">
        <div class="card-header">
          <div>
            <h2 class="card-title">Counter PIN Release</h2>
            <p class="card-subtitle">PC Bridge: <span class="tabular">${escapeHtml(settings.bridge_pc_name)}</span></p>
          </div>
          <span class="pill ${bridgeOnline ? "pill-sage" : "pill-apricot"}">
            <span class="pill-dot"></span>
            ${bridgeOnline ? "Bridge Online" : "Bridge Offline"}
          </span>
        </div>

        <div class="card-body stack-md">
          <div class="pin-display">
            <div class="text-xs" style="font-weight:600; text-transform:uppercase; letter-spacing:0.05em;">
              Enter Student 4-Digit Release PIN
            </div>
            <div class="pin-digits" aria-live="polite">${slotsHtml}</div>
            <div class="text-xs">
              Type on keyboard or tap keypad · Releases paid A4 B&amp;W / Color jobs
            </div>
          </div>

          <div class="search-row">
            <input
              type="text"
              inputmode="numeric"
              maxlength="4"
              class="input tabular"
              id="counter-pin-input"
              placeholder="4-digit PIN (e.g. 4829)"
              value="${escapeHtml(pin)}"
              style="letter-spacing:0.2em; font-weight:700; text-align:center;"
            />
            <button
              type="button"
              class="btn btn-ink"
              id="counter-release-btn"
              ${pin.length !== 4 ? "disabled" : ""}
            >
              Release Print
            </button>
          </div>

          <div class="keypad-grid" role="group" aria-label="Numeric PIN keypad">
            ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "⌫"]
              .map(
                (key) => `
                  <button type="button" class="keypad-btn" data-keypad="${escapeHtml(key)}">
                    ${escapeHtml(key)}
                  </button>
                `
              )
              .join("")}
          </div>

          ${feedbackHtml}

          <div class="pastel-card pastel-butter" style="padding:14px 16px;">
            <div class="text-xs" style="margin-bottom:8px; font-weight:700; color:var(--butter-ink);">
              Single-PC Demo Quick-Fill (${readyJobs.length} paid A4 ready):
            </div>
            <div class="row-wrap">
              ${quickDemoChips || `<span class="text-xs text-secondary">Submit &amp; pay an A4 print job in Student Portal to test a new PIN.</span>`}
            </div>
          </div>
        </div>
      </section>

      <!-- Right: Live Printer Spooler & Routing Log -->
      <section class="stack-md">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Connected USB Printers &amp; Bridge Status</h2>
              <p class="card-subtitle">Only verified A4 B&amp;W and A4 Color jobs auto-spool here; custom prints stay with staff.</p>
            </div>
          </div>
          <div class="card-body">
            ${bridgePipelineSvg(bridgeOnline)}
            <div class="form-grid-2">
              <div class="pastel-card pastel-olive printer-device-card">
                ${printerHardwareSvg("bw", bridgeOnline)}
                <div style="flex:1; min-width:0;">
                  <div class="row-between">
                    <strong style="font-size:0.86rem;">${escapeHtml(settings.printers.bw)}</strong>
                    <span class="pill ${bridgeOnline ? "pill-sky" : "pill-apricot"}">${bridgeOnline ? "Ready" : "Paused"}</span>
                  </div>
                  <div class="text-xs text-secondary" style="margin-top:4px;">Tray 1: A4 75gsm · Auto-duplex enabled</div>
                </div>
              </div>
              <div class="pastel-card pastel-blush printer-device-card">
                ${printerHardwareSvg("color", bridgeOnline)}
                <div style="flex:1; min-width:0;">
                  <div class="row-between">
                    <strong style="font-size:0.86rem;">${escapeHtml(settings.printers.color)}</strong>
                    <span class="pill ${bridgeOnline ? "pill-butter" : "pill-neutral"}">${bridgeOnline ? "Ready" : "Paused"}</span>
                  </div>
                  <div class="text-xs text-secondary" style="margin-top:4px;">Tray 1: A4 80gsm Color · Ink levels 84%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Printing / Released to Printer Log</h2>
              <p class="card-subtitle">Live audit of auto-printed A4 PIN releases vs. staff-assigned custom jobs.</p>
            </div>
            <span class="pill pill-sky tabular">${logs.length} entries</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Job &amp; Token</th>
                  <th>Routing &amp; Destination</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${logRowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  `;

  const pinInput = container.querySelector("#counter-pin-input");
  pinInput?.addEventListener("input", (e) => {
    const clean = e.target.value.replace(/\D/g, "").slice(0, 4);
    actions.setCounterPin(clean);
  });
  pinInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (ui.counterPin || "").length === 4) {
      actions.releaseCounterPin();
    }
  });

  container.querySelector("#counter-release-btn")?.addEventListener("click", () => {
    actions.releaseCounterPin();
  });

  container.querySelectorAll("[data-keypad]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-keypad");
      const cur = ui.counterPin || "";
      if (key === "Clear") {
        actions.setCounterPin("");
      } else if (key === "⌫") {
        actions.setCounterPin(cur.slice(0, -1));
      } else if (cur.length < 4) {
        actions.setCounterPin(cur + key);
      }
    });
  });

  container.querySelectorAll("[data-fill-pin]").forEach((btn) => {
    btn.addEventListener("click", () => {
      actions.setCounterPin(btn.getAttribute("data-fill-pin") || "");
    });
  });
}
