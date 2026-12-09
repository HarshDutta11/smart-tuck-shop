import { escapeHtml } from "./format.js";

/**
 * Renders the top Shop Timings & PC Print Bridge status banner.
 * Allows toggling the active campus time window for demo/testing.
 */
export function renderStatusBanner(container, state, { onWindowChange }) {
  const { settings } = state;
  const activeId = settings.active_window_override || "morning";
  const windows = settings.windows || [];
  const activeWin = windows.find((w) => w.id === activeId) || windows[0];
  const isLunch = activeWin && activeWin.id === "lunch";
  const bridgeOnline = Boolean(settings.print_bridge_online);

  const chipsHtml = windows
    .map((win) => {
      const isCurrent = win.id === activeId;
      let pillClass = "pill-neutral";
      if (isCurrent) {
        pillClass = win.is_open ? "pill-sky" : "pill-apricot";
      }
      return `
        <button
          type="button"
          class="pill ${pillClass}"
          style="cursor:pointer;"
          data-window-id="${escapeHtml(win.id)}"
          title="${escapeHtml(win.note)}"
        >
          <span class="pill-dot"></span>
          <span>${escapeHtml(win.label)}: <span class="tabular">${escapeHtml(win.hours)}</span></span>
        </button>
      `;
    })
    .join("");

  const openNotice = isLunch
    ? `<span class="pill pill-apricot"><span class="pill-dot"></span>Lunch Break Closed (1:15–2:00 PM) · Queue PINs for 2:00 PM</span>`
    : `<span class="pill pill-sage"><span class="pill-dot"></span>Shop Open · ${escapeHtml(activeWin?.note || "")}</span>`;

  const bridgePill = bridgeOnline
    ? `<span class="pill pill-sage"><span class="pill-dot"></span>PC Print Bridge Online (${escapeHtml(settings.bridge_pc_name)}) · A4 B&amp;W &amp; Color</span>`
    : `<span class="pill pill-apricot"><span class="pill-dot"></span>PC Print Bridge Offline · PIN release paused</span>`;

  container.innerHTML = `
    <div class="container status-banner-grid">
      <div class="timings-strip">
        ${openNotice}
        <div class="window-chips" role="group" aria-label="Simulate campus time window">
          ${chipsHtml}
        </div>
      </div>
      <div class="bridge-strip">
        ${bridgePill}
      </div>
    </div>
  `;

  container.querySelectorAll("[data-window-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextId = btn.getAttribute("data-window-id");
      if (nextId && nextId !== activeId) {
        onWindowChange(nextId);
      }
    });
  });
}
