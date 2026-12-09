/**
 * Boutique Editorial SVG Graphics & Tactile Clay/Terracotta (#B87352) Icons
 * for Smart Tuck Shop Portal.
 */

import { escapeHtml, formatINR } from "./format.js";

/**
 * Rich rounded showcase card (espresso #231712 & terracotta #7A442E studio backdrop)
 * with angled tablet/kiosk mockup displaying live 4-Digit Counter PIN, A4 preview & shop status.
 */
export function showcaseKioskHtml(state) {
  const { settings, print_jobs: printJobs } = state;
  const readyJob =
    printJobs.find((j) => j.status === "Paid - Ready for PIN") || printJobs[0];
  const activeWin =
    (settings.windows || []).find((w) => w.id === settings.active_window_override) ||
    (settings.windows || [])[0];
  const bridgeOnline = Boolean(settings.print_bridge_online);

  const livePin = readyJob && readyJob.pin ? readyJob.pin : "4829";
  const fileName = readyJob ? readyJob.file_name : "DBMS_Lab_Manual.pdf";
  const formatLabel = readyJob ? readyJob.format_label : "A4 B&W";
  const pagesInfo = readyJob ? `${readyJob.pages}p × ${readyJob.copies}` : "14p × 1";
  const amountStr = readyJob ? formatINR(readyJob.amount_inr) : "₹21";

  return `
    <div class="showcase-card" aria-label="Live Campus Print Kiosk Preview">
      <div class="showcase-caption">
        <span class="showcase-live-badge">
          <span class="pill-dot" style="background:${bridgeOnline ? "#A8D5BA" : "#F5B89E"};"></span>
          ${bridgeOnline ? "PC Print Bridge Live" : "Bridge Paused"}
        </span>
        <span class="tabular">${escapeHtml(activeWin?.hours || "8:30 AM – 1:15 PM")}</span>
      </div>

      <div class="showcase-tablet">
        <div class="showcase-tablet-head">
          <div>
            <div style="font-family:var(--font-serif); font-size:1.05rem; font-weight:600;">Counter Terminal</div>
            <div class="text-xs text-muted">${escapeHtml(settings.bridge_pc_name)} · Self-Print Kiosk</div>
          </div>
          <span class="pill pill-sage" style="font-size:0.7rem;">UPI Verified</span>
        </div>

        <div class="showcase-pin-tile">
          <div>
            <div class="text-xs" style="font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--sky-ink);">
              4-Digit Counter PIN
            </div>
            <div class="text-xs text-secondary">Enter at desk to spool A4</div>
          </div>
          <div class="showcase-pin-code">${escapeHtml(livePin)}</div>
        </div>

        <div class="showcase-print-mini">
          <div style="display:flex; align-items:center; gap:9px; min-width:0;">
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect x="4" y="2" width="16" height="22" rx="3" fill="#FFFFFF" stroke="#B87352" stroke-width="1.6"/>
              <path d="M8 9H16M8 13H16M8 17H13" stroke="#7A442E" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <div style="min-width:0;">
              <div style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:165px;">
                ${escapeHtml(fileName)}
              </div>
              <div class="text-xs text-secondary">${escapeHtml(formatLabel)} · ${escapeHtml(pagesInfo)}</div>
            </div>
          </div>
          <strong class="tabular">${escapeHtml(amountStr)}</strong>
        </div>
      </div>

      <div class="showcase-caption">
        <span>${escapeHtml(activeWin?.label || "Morning Window")}</span>
        <span>Block-C Campus Tuck &amp; Print</span>
      </div>
    </div>
  `;
}

/**
 * Tactile clay/terracotta (#B87352) 3D-style duotone icons for Hero & KPI tiles.
 */
export function clayStoreIconSvg() {
  return `
    <div class="clay-icon-box" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M5 10.5H23L21.5 23C21.35 24.1 20.4 25 19.3 25H8.7C7.6 25 6.65 24.1 6.5 23L5 10.5Z" fill="#B87352"/>
        <path d="M5 10.5H23L22.2 14H5.8L5 10.5Z" fill="#8C4F35"/>
        <path d="M9.5 10.5V8.5C9.5 6.01 11.51 4 14 4C16.49 4 18.5 6.01 18.5 8.5V10.5" stroke="#7A442E" stroke-width="2" stroke-linecap="round"/>
        <circle cx="11" cy="18" r="1.4" fill="#FAF7F2"/>
        <circle cx="17" cy="18" r="1.4" fill="#FAF7F2"/>
      </svg>
    </div>
  `;
}

export function clayPrintIconSvg() {
  return `
    <div class="clay-icon-box" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect x="7" y="4" width="14" height="7" rx="2" fill="#FAF7F2" stroke="#B87352" stroke-width="1.8"/>
        <rect x="3.5" y="10" width="21" height="10" rx="3.5" fill="#B87352"/>
        <rect x="7.5" y="16" width="13" height="8" rx="1.8" fill="#FAF7F2" stroke="#8C4F35" stroke-width="1.6"/>
        <path d="M10.5 19.5H17.5M10.5 21.8H15" stroke="#B87352" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="20.5" cy="13.5" r="1.4" fill="#FAF7F2"/>
      </svg>
    </div>
  `;
}

export function clayKpiIconSvg(kind) {
  if (kind === "rupee") {
    return `
      <div class="clay-icon-box" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#B87352"/>
          <path d="M8.5 7.5H15.5M8.5 11H15.5M13.5 7.5C15.2 7.5 15.2 12.2 11.4 12.2H8.5L14 17.5" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
    `;
  }
  if (kind === "pin") {
    return `
      <div class="clay-icon-box" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="18" height="14" rx="4" fill="#B87352"/>
          <path d="M7.5 11.5H16.5M7.5 15H13" stroke="#FAF7F2" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }
  if (kind === "staff") {
    return `
      <div class="clay-icon-box" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="5" y="3" width="14" height="18" rx="3" fill="#B87352"/>
          <path d="M8.5 9H15.5M8.5 13H15.5M8.5 16.5H12.5" stroke="#FAF7F2" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }
  return `
    <div class="clay-icon-box" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M12 3L22 20H2L12 3Z" fill="#B87352"/>
        <path d="M12 9.5V13.5M12 16.5H12.01" stroke="#FAF7F2" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </div>
  `;
}

/**
 * Custom per-SKU / per-category tactile clay-toned illustration inside a 52x52 icon tile.
 */
export function itemIllustrationSvg(item) {
  const sku = item.sku || "";

  if (sku === "NB-240R") {
    return `
      <div class="store-item-icon icon-bg-sky" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <rect x="9" y="5" width="20" height="26" rx="3" fill="#FFFFFF" stroke="#B87352" stroke-width="1.6"/>
          <path d="M6.5 9.5H10.5M6.5 14H10.5M6.5 18.5H10.5M6.5 23H10.5M6.5 27.5H10.5" stroke="#7A442E" stroke-width="1.7" stroke-linecap="round"/>
          <path d="M14 11.5H24M14 16H24M14 20.5H21" stroke="#B87352" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }

  if (sku === "NB-PR160") {
    return `
      <div class="store-item-icon icon-bg-apricot" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <rect x="8" y="5" width="20" height="26" rx="3" fill="#B87352"/>
          <rect x="8" y="5" width="4.5" height="26" rx="1" fill="#7A442E"/>
          <rect x="16" y="10" width="9" height="6" rx="1.2" fill="#FFFFFF"/>
          <path d="M16 21H24M16 24.5H22" stroke="#FAF7F2" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }

  if (sku === "NB-EX50") {
    return `
      <div class="store-item-icon icon-bg-neutral" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <rect x="11" y="7" width="17" height="22" rx="2" fill="#E6CEC0"/>
          <rect x="8" y="9" width="17" height="22" rx="2" fill="#FFFFFF" stroke="#B87352" stroke-width="1.5"/>
          <path d="M12 14.5H21M12 18.5H21M12 22.5H19" stroke="#B87352" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }

  if (sku === "PN-TRM" || sku === "PN-BFP5") {
    return `
      <div class="store-item-icon icon-bg-sky" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <g transform="translate(7 24) rotate(-45)">
            <rect x="0" y="0" width="21" height="6.5" rx="2.5" fill="#B87352"/>
            <rect x="4" y="1" width="7" height="4.5" rx="1" fill="#FAF7F2"/>
            <path d="M21 1.2L26.5 3.25L21 5.3Z" fill="#2A2623"/>
          </g>
        </svg>
      </div>
    `;
  }

  if (sku === "PN-HL4") {
    return `
      <div class="store-item-icon icon-bg-butter" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <rect x="8" y="10" width="6" height="19" rx="2" fill="#B87352"/>
          <rect x="16" y="10" width="6" height="19" rx="2" fill="#7A442E"/>
          <rect x="24" y="10" width="6" height="19" rx="2" fill="#D6D3B9" stroke="#7A442E" stroke-width="1.3"/>
        </svg>
      </div>
    `;
  }

  if (item.category === "Geometry") {
    return `
      <div class="store-item-icon icon-bg-butter" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <path d="M7 28V8L27 28H7Z" fill="#B87352"/>
          <path d="M12 23.5V16.5L19 23.5H12Z" fill="#FAF7F2"/>
        </svg>
      </div>
    `;
  }

  if (item.category === "Files") {
    return `
      <div class="store-item-icon icon-bg-apricot" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <path d="M6 11C6 9.6 7.1 8.5 8.5 8.5H14.5L17 11H27.5C28.9 11 30 12.1 30 13.5V25C30 26.4 28.9 27.5 27.5 27.5H8.5C7.1 27.5 6 26.4 6 25V11Z" fill="#B87352"/>
          <rect x="11" y="16" width="14" height="6" rx="1.5" fill="#FAF7F2"/>
        </svg>
      </div>
    `;
  }

  // Badminton Shuttlecock
  if (sku === "HS-SHT3") {
    return `
      <div class="store-item-icon icon-bg-sage" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <path d="M12 7L24 7L20.5 21H15.5L12 7Z" fill="#FFFFFF" stroke="#B87352" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M15 7L17 21M21 7L19 21M13.5 13H22.5" stroke="#B87352" stroke-width="1.2"/>
          <path d="M15.5 21H20.5V24.5C20.5 26.2 19.4 27.5 18 27.5C16.6 27.5 15.5 26.2 15.5 24.5V21Z" fill="#B87352"/>
        </svg>
      </div>
    `;
  }

  // Foldable Bed Study Table
  if (sku === "HS-TBL") {
    return `
      <div class="store-item-icon icon-bg-butter" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <rect x="6" y="12" width="24" height="6" rx="2" fill="#B87352"/>
          <path d="M10 18L8 28M26 18L28 28" stroke="#7A442E" stroke-width="2.2" stroke-linecap="round"/>
          <rect x="12" y="13.5" width="12" height="2.2" rx="1" fill="#FAF7F2"/>
        </svg>
      </div>
    `;
  }

  // Study Desk Lamp
  if (sku === "HS-LMP") {
    return `
      <div class="store-item-icon icon-bg-apricot" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
          <rect x="11" y="26" width="14" height="3.5" rx="1.5" fill="#7A442E"/>
          <path d="M18 26V16L23 11" stroke="#B87352" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M19 8L27 12L23.5 16.5L16.5 12.5L19 8Z" fill="#B87352"/>
        </svg>
      </div>
    `;
  }

  // 4-Socket Extension Board
  return `
    <div class="store-item-icon icon-bg-sky" aria-hidden="true">
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
        <rect x="6" y="12" width="24" height="12" rx="3" fill="#B87352"/>
        <circle cx="11.5" cy="18" r="2" fill="#FAF7F2"/>
        <circle cx="18" cy="18" r="2" fill="#FAF7F2"/>
        <circle cx="24.5" cy="18" r="2" fill="#FAF7F2"/>
      </svg>
    </div>
  `;
}

export function printModeIconSvg(kind) {
  if (kind === "a4_bw") {
    return `
      <div class="clay-icon-box" style="width:42px;height:42px;border-radius:11px;" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="6" y="4" width="12" height="5" rx="1" fill="#FFFFFF" stroke="#B87352" stroke-width="1.5"/>
          <rect x="3.5" y="9" width="17" height="8" rx="2" fill="#B87352"/>
          <rect x="7" y="14" width="10" height="6" rx="1" fill="#FFFFFF" stroke="#7A442E" stroke-width="1.4"/>
        </svg>
      </div>
    `;
  }
  if (kind === "a4_color") {
    return `
      <div class="clay-icon-box" style="width:42px;height:42px;border-radius:11px;" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="6" y="4" width="12" height="5" rx="1" fill="#FFFFFF" stroke="#B87352" stroke-width="1.5"/>
          <rect x="3.5" y="9" width="17" height="8" rx="2" fill="#B87352"/>
          <circle cx="8.5" cy="12.5" r="1.2" fill="#CEDCE6"/>
          <circle cx="12" cy="12.5" r="1.2" fill="#EBE2CC"/>
          <circle cx="15.5" cy="12.5" r="1.2" fill="#D6D3B9"/>
          <rect x="7" y="14" width="10" height="6" rx="1" fill="#FFFFFF" stroke="#7A442E" stroke-width="1.4"/>
        </svg>
      </div>
    `;
  }
  return `
    <div class="clay-icon-box" style="width:42px;height:42px;border-radius:11px;" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="6" y="4" width="13" height="16" rx="2" fill="#B87352"/>
        <path d="M4.5 7.5H7.5M4.5 11H7.5M4.5 14.5H7.5M4.5 18H7.5" stroke="#7A442E" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M10.5 9.5H15.5M10.5 13H15.5" stroke="#FAF7F2" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </div>
  `;
}

export function sidednessDiagramSvg(sides) {
  const isDouble = sides === "double";
  return `
    <div class="sided-diagram" aria-hidden="true">
      <svg width="46" height="32" viewBox="0 0 46 32" fill="none">
        <rect x="3" y="4" width="16" height="22" rx="2" fill="#FFFFFF" stroke="#B87352" stroke-width="1.5"/>
        <path d="M6.5 9.5H15.5M6.5 13H15.5M6.5 16.5H13" stroke="#B87352" stroke-width="1.3" stroke-linecap="round"/>
        <rect x="26" y="4" width="16" height="22" rx="2" fill="${isDouble ? "#D6D3B9" : "#F5F2EB"}" stroke="${isDouble ? "#7A442E" : "#C9BFAE"}" stroke-width="1.4" ${isDouble ? "" : 'stroke-dasharray="2.5 2"'}/>
        ${
          isDouble
            ? `<path d="M29.5 9.5H38.5M29.5 13H38.5M29.5 16.5H36" stroke="#273422" stroke-width="1.3" stroke-linecap="round"/>`
            : `<path d="M31 15H37" stroke="#9B9285" stroke-width="1.3" stroke-linecap="round"/>`
        }
      </svg>
      <span class="text-xs text-secondary">${isDouble ? "Front & Back (2 pages/sheet)" : "Front Only (1 page/sheet)"}</span>
    </div>
  `;
}

export function bridgePipelineSvg(bridgeOnline) {
  const lineColor = bridgeOnline ? "#7A442E" : "#B87352";
  const nodeBg = bridgeOnline ? "#D6D3B9" : "#E6CEC0";
  return `
    <div class="pipeline-graphic" aria-hidden="true">
      <svg viewBox="0 0 540 64" width="100%" height="64" fill="none">
        <path d="M96 32H172" stroke="${lineColor}" stroke-width="1.8" stroke-dasharray="${bridgeOnline ? "none" : "4 3"}"/>
        <path d="M266 32H344" stroke="${lineColor}" stroke-width="1.8" stroke-dasharray="${bridgeOnline ? "none" : "4 3"}"/>
        <path d="M438 32H468" stroke="${lineColor}" stroke-width="1.8" stroke-dasharray="${bridgeOnline ? "none" : "4 3"}"/>

        <rect x="4" y="10" width="92" height="44" rx="10" fill="#CEDCE6"/>
        <text x="50" y="29" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1F394D" font-family="DM Sans, sans-serif">UPI Paid</text>
        <text x="50" y="43" text-anchor="middle" font-size="9.5" fill="#1F394D" font-family="JetBrains Mono, monospace">PIN Unlocked</text>

        <rect x="172" y="10" width="94" height="44" rx="10" fill="#EBE2CC"/>
        <text x="219" y="29" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1F1D1B" font-family="DM Sans, sans-serif">Counter PC</text>
        <text x="219" y="43" text-anchor="middle" font-size="9.5" fill="#4A4641" font-family="JetBrains Mono, monospace">4-Digit Check</text>

        <rect x="344" y="10" width="94" height="44" rx="10" fill="${nodeBg}"/>
        <text x="391" y="29" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1F1D1B" font-family="DM Sans, sans-serif">Print Bridge</text>
        <text x="391" y="43" text-anchor="middle" font-size="9.5" fill="#4A4641" font-family="JetBrains Mono, monospace">${bridgeOnline ? "USB Active" : "Paused"}</text>

        <rect x="468" y="10" width="68" height="44" rx="10" fill="#E6CEC0"/>
        <rect x="492" y="17" width="20" height="7" rx="1" fill="#FFFFFF"/>
        <rect x="486" y="24" width="32" height="12" rx="3" fill="#B87352"/>
        <rect x="492" y="33" width="20" height="10" rx="1" fill="#FFFFFF"/>
      </svg>
    </div>
  `;
}

export function printerHardwareSvg(kind, online) {
  const body = kind === "color" ? "#B87352" : "#7A442E";
  return `
    <div class="clay-icon-box" style="width:42px;height:42px;border-radius:12px;" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        <rect x="7" y="4" width="14" height="6" rx="1.5" fill="#FFFFFF"/>
        <rect x="4" y="10" width="20" height="9" rx="2.5" fill="${body}"/>
        <circle cx="20" cy="13.5" r="1.3" fill="${online ? "#D6D3B9" : "#E6CEC0"}"/>
        <rect x="7.5" y="16" width="13" height="7.5" rx="1.5" fill="#FFFFFF"/>
        <path d="M10.5 19.5H17.5M10.5 21.5H15" stroke="${body}" stroke-width="1.3" stroke-linecap="round"/>
      </svg>
    </div>
  `;
}

export function busyWindowsChartSvg(windows) {
  const maxVal = Math.max(
    ...windows.flatMap((w) => [w.print_jobs, w.pickups]),
    10
  );
  const barAreaH = 88;
  const colW = 76;
  const startX = 18;
  const width = startX * 2 + windows.length * colW;

  const columns = windows
    .map((w, idx) => {
      const x = startX + idx * colW;
      const printH = Math.max(4, Math.round((w.print_jobs / maxVal) * barAreaH));
      const pickH = Math.max(4, Math.round((w.pickups / maxVal) * barAreaH));
      const isLunch = w.slot.includes("1:15");
      const shortSlot = w.slot.split("–")[0].trim();

      return `
        <g>
          ${
            isLunch
              ? `<rect x="${x + 4}" y="8" width="${colW - 8}" height="${barAreaH + 4}" rx="6" fill="#E6CEC0" opacity="0.6" />`
              : ""
          }
          <rect x="${x + 14}" y="${12 + (barAreaH - printH)}" width="18" height="${printH}" rx="4" fill="#1F394D" />
          <text x="${x + 23}" y="${8 + (barAreaH - printH)}" text-anchor="middle" font-size="9" font-weight="700" fill="#1F394D" font-family="JetBrains Mono, monospace">${w.print_jobs}</text>

          <rect x="${x + 36}" y="${12 + (barAreaH - pickH)}" width="18" height="${pickH}" rx="4" fill="#B87352" />
          <text x="${x + 45}" y="${8 + (barAreaH - pickH)}" text-anchor="middle" font-size="9" font-weight="700" fill="#7A442E" font-family="JetBrains Mono, monospace">${w.pickups}</text>

          <text x="${x + 34}" y="${barAreaH + 26}" text-anchor="middle" font-size="9.5" fill="#4A4641" font-family="JetBrains Mono, monospace">${shortSlot}</text>
        </g>
      `;
    })
    .join("");

  return `
    <div class="chart-frame">
      <div class="row-between" style="margin-bottom:6px;">
        <span class="text-xs text-secondary" style="font-weight:600;">Hourly Prints vs. Counter Pickups</span>
        <div class="row-wrap text-xs">
          <span class="legend-dot" style="background:#1F394D;"></span><span>Prints</span>
          <span class="legend-dot" style="background:#B87352; margin-left:6px;"></span><span>Pickups</span>
        </div>
      </div>
      <svg viewBox="0 0 ${width} ${barAreaH + 34}" width="100%" height="126" role="img" aria-label="Busy campus print and pickup windows chart">
        <line x1="12" y1="${barAreaH + 12}" x2="${width - 12}" y2="${barAreaH + 12}" stroke="#E2DDD3" stroke-width="1" />
        ${columns}
      </svg>
    </div>
  `;
}

export function inventoryHealthBarSvg(inventory) {
  const total = Math.max(inventory.length, 1);
  const inCount = inventory.filter((i) => i.status === "In Stock").length;
  const lowCount = inventory.filter((i) => i.status === "Low Stock").length;
  const outCount = inventory.filter((i) => i.status === "Out of Stock").length;

  const inPct = Math.round((inCount / total) * 100);
  const lowPct = Math.round((lowCount / total) * 100);
  const outPct = Math.max(0, 100 - inPct - lowPct);

  return `
    <div class="stack-xs" style="margin-bottom:10px;">
      <div class="segmented-health-bar" role="img" aria-label="Stock health distribution">
        <span style="width:${inPct}%; background:#7B8C59;" title="In Stock: ${inCount}"></span>
        <span style="width:${lowPct}%; background:#C79E4C;" title="Low Stock: ${lowCount}"></span>
        <span style="width:${outPct}%; background:#B87352;" title="Out of Stock: ${outCount}"></span>
      </div>
      <div class="row-between text-xs text-secondary tabular">
        <span>● ${inCount} In Stock</span>
        <span>● ${lowCount} Low</span>
        <span>● ${outCount} Out</span>
      </div>
    </div>
  `;
}
