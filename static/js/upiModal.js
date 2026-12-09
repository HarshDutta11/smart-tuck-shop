import { escapeHtml, formatINR } from "./format.js";

/**
 * Renders a simulated UPI Payment modal for unlocking 4-digit print PINs
 * or settling a stationery pickup basket.
 */
export function renderUpiModal(modalRoot, modalState, { onConfirmPaid, onKeepUnpaid, onClose }) {
  if (!modalState) {
    modalRoot.innerHTML = "";
    return;
  }

  const {
    title,
    subtitle,
    amountInr,
    upiId,
    tokenLabel,
    allowUnpaidOption,
    busy,
  } = modalState;

  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="upi-modal-title">
      <div class="modal-card">
        <div class="card-header">
          <div>
            <h2 class="card-title" id="upi-modal-title">${escapeHtml(title)}</h2>
            <p class="card-subtitle">${escapeHtml(subtitle)}</p>
          </div>
          <button type="button" class="btn btn-sm" id="upi-close-btn" ${busy ? "disabled" : ""}>Close</button>
        </div>
        <div class="card-body stack-md">
          <div class="upi-qr-box">
            <svg width="116" height="116" viewBox="0 0 116 116" aria-hidden="true">
              <rect x="2" y="2" width="112" height="112" rx="8" fill="#FAF7F2" stroke="#DDD4C5" />
              <rect x="12" y="12" width="26" height="26" rx="3" fill="none" stroke="#211F1C" stroke-width="4" />
              <rect x="20" y="20" width="10" height="10" fill="#211F1C" />
              <rect x="78" y="12" width="26" height="26" rx="3" fill="none" stroke="#211F1C" stroke-width="4" />
              <rect x="86" y="20" width="10" height="10" fill="#211F1C" />
              <rect x="12" y="78" width="26" height="26" rx="3" fill="none" stroke="#211F1C" stroke-width="4" />
              <rect x="20" y="86" width="10" height="10" fill="#211F1C" />
              <path d="M48 14h10v10H48zM62 14h8v18h-8zM48 32h10v12H48zM14 48h18v8H14zM40 48h16v10H40zM64 46h12v14H64zM84 48h20v8H84zM46 66h14v12H46zM68 68h14v10H68zM88 64h16v16H88zM48 86h16v16H48zM72 88h12v14H72zM92 88h12v14H92z" fill="#211F1C" />
            </svg>
            <div class="tabular" style="font-size:1.35rem; font-weight:700; color:var(--ink-primary);">
              ${escapeHtml(formatINR(amountInr))}
            </div>
            <div class="text-xs text-muted">
              UPI VPA: <span class="tabular">${escapeHtml(upiId)}</span> · Ref <span class="tabular">${escapeHtml(tokenLabel)}</span>
            </div>
          </div>

          <div class="notice notice-sky text-xs">
            <span>Simulated UPI Demo: Clicking <strong>Simulate UPI Success</strong> immediately verifies payment and unlocks your 4-digit Counter PIN.</span>
          </div>

          <div class="stack-xs">
            <button type="button" class="btn btn-sage" id="upi-confirm-btn" ${busy ? "disabled" : ""}>
              ${busy ? "Verifying UPI..." : `Simulate UPI Success (${escapeHtml(formatINR(amountInr))})`}
            </button>
            ${
              allowUnpaidOption
                ? `<button type="button" class="btn" id="upi-unpaid-btn" ${busy ? "disabled" : ""}>
                    Save Job as Unpaid (Keep PIN Locked)
                  </button>`
                : ""
            }
          </div>
        </div>
      </div>
    </div>
  `;

  modalRoot.querySelector("#upi-close-btn")?.addEventListener("click", onClose);
  modalRoot.querySelector("#upi-confirm-btn")?.addEventListener("click", onConfirmPaid);
  modalRoot.querySelector("#upi-unpaid-btn")?.addEventListener("click", onKeepUnpaid);
}
