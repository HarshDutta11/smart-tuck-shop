import { api } from "./api.js";
import { renderStatusBanner } from "./banner.js";
import { renderCounterRelease } from "./counterRelease.js";
import { computePrintQuote, formatINR } from "./format.js";
import { renderOwnerDashboard } from "./ownerDashboard.js";
import { renderStudentPortal } from "./studentPortal.js";
import { renderUpiModal } from "./upiModal.js";

const bannerRoot = document.getElementById("status-banner");
const workspaceRoot = document.getElementById("workspace-root");
const modalRoot = document.getElementById("modal-root");
const navPinCountEl = document.getElementById("nav-ready-pin-count");
const lastSyncEl = document.getElementById("last-sync-label");
const resetBtn = document.getElementById("reset-demo-btn");

let appState = null;

const uiState = {
  activeView: "student", // "student" | "counter" | "owner"
  studentTab: "stock",   // "stock" | "print"
  searchQuery: "",
  category: "All",
  onlyInStock: false,
  studentName: "",
  basket: [], // [{ id, qty }]
  requestedRestockIds: [],
  pickupFeedback: "",
  printFeedback: "",
  printForm: {
    mode: "a4_bw",
    customType: "spiral_binding",
    sides: "single",
    pages: 8,
    copies: 1,
    fileName: "",
    manualTitle: "OS_Lab_Assignment.pdf",
    pdfNotice: "",
  },
  counterPin: "",
  counterFeedback: null,
  ownerQueueFilter: "All",
  ownerInvSearch: "",
  upiModal: null,
};

function preserveFocusRender(renderFn) {
  const active = document.activeElement;
  const activeId = active && active.id ? active.id : null;
  const selStart = active && typeof active.selectionStart === "number" ? active.selectionStart : null;
  const selEnd = active && typeof active.selectionEnd === "number" ? active.selectionEnd : null;

  renderFn();

  if (activeId) {
    const nextEl = document.getElementById(activeId);
    if (nextEl && typeof nextEl.focus === "function") {
      nextEl.focus({ preventScroll: true });
      if (selStart !== null && typeof nextEl.setSelectionRange === "function") {
        try {
          nextEl.setSelectionRange(selStart, selEnd ?? selStart);
        } catch {
          // Ignore for number/search inputs where selection range is unsupported
        }
      }
    }
  }
}

function updateNavTabs() {
  document.querySelectorAll(".view-tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.getAttribute("data-view") === uiState.activeView);
  });
  if (appState && navPinCountEl) {
    const readyCount = appState.print_jobs.filter((j) => j.status === "Paid - Ready for PIN").length;
    navPinCountEl.textContent = String(readyCount);
  }
  if (lastSyncEl) {
    const now = new Date();
    lastSyncEl.textContent = `Python Flask Synced · ${now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }
}

function renderAll() {
  if (!appState) return;
  updateNavTabs();

  renderStatusBanner(bannerRoot, appState, {
    onWindowChange: async (windowId) => {
      const res = await api.updateSettings({ active_window_override: windowId });
      appState = res.state;
      renderAll();
    },
  });

  preserveFocusRender(() => {
    if (uiState.activeView === "student") {
      renderStudentPortal(workspaceRoot, appState, uiState, actions);
    } else if (uiState.activeView === "counter") {
      renderCounterRelease(workspaceRoot, appState, uiState, actions);
    } else {
      renderOwnerDashboard(workspaceRoot, appState, uiState, actions);
    }
  });

  renderUpiModal(modalRoot, uiState.upiModal, {
    onClose: () => {
      uiState.upiModal = null;
      renderAll();
    },
    onConfirmPaid: async () => {
      if (!uiState.upiModal) return;
      const action = uiState.upiModal.onConfirmPaid;
      uiState.upiModal.busy = true;
      renderAll();
      try {
        await action();
        uiState.upiModal = null;
      } finally {
        renderAll();
      }
    },
    onKeepUnpaid: async () => {
      if (!uiState.upiModal || !uiState.upiModal.onKeepUnpaid) return;
      const action = uiState.upiModal.onKeepUnpaid;
      uiState.upiModal.busy = true;
      renderAll();
      try {
        await action();
        uiState.upiModal = null;
      } finally {
        renderAll();
      }
    },
  });
}

const actions = {
  setStudentTab(tab) {
    uiState.studentTab = tab;
    renderAll();
  },
  setSearchQuery(val) {
    uiState.searchQuery = val;
    renderAll();
  },
  setCategory(cat) {
    uiState.category = cat;
    renderAll();
  },
  setOnlyInStock(flag) {
    uiState.onlyInStock = Boolean(flag);
    renderAll();
  },
  setStudentName(name, shouldRender = true) {
    uiState.studentName = name;
    if (shouldRender) renderAll();
  },
  addToBasket(itemId) {
    const inv = appState.inventory.find((i) => i.id === itemId);
    if (!inv || inv.stock <= 0) return;
    const existing = uiState.basket.find((b) => b.id === itemId);
    if (existing) {
      if (existing.qty < inv.stock) existing.qty += 1;
    } else {
      uiState.basket.push({ id: itemId, qty: 1 });
    }
    uiState.pickupFeedback = "";
    renderAll();
  },
  updateBasketQty(itemId, delta) {
    const inv = appState.inventory.find((i) => i.id === itemId);
    const existing = uiState.basket.find((b) => b.id === itemId);
    if (!existing) return;
    const nextQty = existing.qty + delta;
    if (nextQty <= 0) {
      uiState.basket = uiState.basket.filter((b) => b.id !== itemId);
    } else if (!inv || nextQty <= inv.stock) {
      existing.qty = nextQty;
    }
    renderAll();
  },
  async requestRestock(itemId) {
    const res = await api.requestRestock(itemId);
    appState = res.state;
    if (!uiState.requestedRestockIds.includes(itemId)) {
      uiState.requestedRestockIds.push(itemId);
    }
    renderAll();
  },
  async recordSearchMiss(term) {
    const clean = term.trim();
    if (!clean) return;
    const res = await api.recordSearchMiss(clean);
    appState = res.state;
    uiState.searchQuery = "";
    uiState.pickupFeedback = `Request logged for "${clean}". Shop owner can now see this in Restock Queue.`;
    renderAll();
  },
  checkoutPickup(method) {
    if (uiState.basket.length === 0) return;
    const total = uiState.basket.reduce((sum, entry) => {
      const inv = appState.inventory.find((i) => i.id === entry.id);
      return sum + (inv ? inv.price * entry.qty : 0);
    }, 0);

    const executeOrder = async (payMethod) => {
      try {
        const res = await api.createPickupOrder({
          student_name: uiState.studentName || "Campus Student",
          items: uiState.basket,
          payment_method: payMethod,
        });
        appState = res.state;
        uiState.basket = [];
        uiState.pickupFeedback = `Pickup token ${res.order.id} confirmed (${res.order.payment_method}) · Total ${formatINR(res.order.total_inr)}.`;
      } catch (err) {
        uiState.pickupFeedback = err.message;
      }
    };

    if (method === "upi") {
      uiState.upiModal = {
        title: "Pay Pickup Order via UPI",
        subtitle: "Instant campus tuck shop pre-order settlement",
        amountInr: total,
        upiId: appState.settings.upi_id,
        tokenLabel: "PICKUP-NEW",
        allowUnpaidOption: false,
        busy: false,
        onConfirmPaid: () => executeOrder("upi"),
      };
      renderAll();
    } else {
      executeOrder("counter").then(renderAll);
    }
  },
  async uploadPdf(file) {
    try {
      const result = await api.parsePdf(file);
      uiState.printForm.fileName = result.file_name;
      uiState.printForm.pages = result.pages;
      uiState.printForm.pdfNotice = `Detected ${result.pages} page${result.pages === 1 ? "" : "s"} (${result.size_kb} KB) via Python PDF inspector.`;
    } catch (err) {
      uiState.printForm.pdfNotice = err.message;
    }
    renderAll();
  },
  updatePrintForm(patch, skipReRenderIfSame = false) {
    Object.assign(uiState.printForm, patch);
    if (skipReRenderIfSame) {
      // Still update live quote cleanly while preserving input focus
      renderAll();
      return;
    }
    renderAll();
  },
  submitPrintJob({ payViaModal = false, payNow = false }) {
    const pf = uiState.printForm;
    const quote = computePrintQuote(pf.mode, pf.pages, pf.copies, pf.sides, pf.customType);
    const fileName = pf.fileName || pf.manualTitle || "Assignment.pdf";

    const createJob = async (isPaid) => {
      const res = await api.createPrintJob({
        mode: pf.mode,
        custom_type: pf.customType,
        sides: pf.sides,
        pages: pf.pages,
        copies: pf.copies,
        file_name: fileName,
        student_name: uiState.studentName || "Campus Student",
        pay_now: isPaid,
      });
      appState = res.state;
      const job = res.job;
      if (job.route === "staff_counter") {
        uiState.printFeedback = `Job ${job.token} routed to Tuck Shop Staff (${job.format_label}). Collect at staff desk.`;
      } else if (job.paid) {
        uiState.printFeedback = `Payment verified! Job ${job.token} unlocked with 4-digit Counter PIN: ${job.pin}.`;
      } else {
        uiState.printFeedback = `Job ${job.token} saved as Locked - Unpaid. Complete UPI payment to unlock the 4-digit PIN.`;
      }
      pf.fileName = "";
      pf.pdfNotice = "";
    };

    if (payViaModal) {
      uiState.upiModal = {
        title: quote.route === "self_print" ? "Pay via UPI to Unlock 4-Digit PIN" : "Pay Staff-Routed Print via UPI",
        subtitle: `${quote.formatLabel} · ${pf.pages}p × ${pf.copies} (${fileName})`,
        amountInr: quote.amountInr,
        upiId: appState.settings.upi_id,
        tokenLabel: "PRINT-NEW",
        allowUnpaidOption: quote.route === "self_print",
        busy: false,
        onConfirmPaid: () => createJob(true),
        onKeepUnpaid: () => createJob(false),
      };
      renderAll();
    } else {
      createJob(payNow).then(renderAll);
    }
  },
  openPayJobModal(jobId) {
    const job = appState.print_jobs.find((j) => j.id === jobId);
    if (!job) return;
    uiState.upiModal = {
      title: `Unlock PIN for ${job.token}`,
      subtitle: `${job.file_name} (${job.format_label})`,
      amountInr: job.amount_inr,
      upiId: appState.settings.upi_id,
      tokenLabel: job.token,
      allowUnpaidOption: false,
      busy: false,
      onConfirmPaid: async () => {
        const res = await api.payPrintJob(jobId);
        appState = res.state;
        uiState.printFeedback = `UPI paid! ${res.job.token} unlocked — Counter PIN is ${res.job.pin}.`;
      },
    };
    renderAll();
  },
  setCounterPin(pin) {
    uiState.counterPin = pin;
    renderAll();
  },
  async releaseCounterPin() {
    try {
      const res = await api.releasePin(uiState.counterPin);
      if (res.state) appState = res.state;
      uiState.counterFeedback = { ok: true, message: res.message };
      uiState.counterPin = "";
    } catch (err) {
      if (err.payload?.state) appState = err.payload.state;
      uiState.counterFeedback = { ok: false, message: err.message };
    }
    renderAll();
  },
  async toggleBridge(online) {
    const res = await api.updateSettings({ print_bridge_online: online });
    appState = res.state;
    renderAll();
  },
  setOwnerQueueFilter(filter) {
    uiState.ownerQueueFilter = filter;
    renderAll();
  },
  setOwnerInvSearch(val) {
    uiState.ownerInvSearch = val;
    renderAll();
  },
  async payPrintJob(jobId) {
    const res = await api.payPrintJob(jobId);
    appState = res.state;
    renderAll();
  },
  async completeStaffJob(jobId) {
    const res = await api.completeStaffJob(jobId);
    appState = res.state;
    renderAll();
  },
  async updateInventoryItem(itemId, patch) {
    const res = await api.updateInventory(itemId, patch);
    appState = res.state;
    renderAll();
  },
};

// Top View Switcher
document.querySelectorAll(".view-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    uiState.activeView = btn.getAttribute("data-view") || "student";
    renderAll();
  });
});

// Reset Demo Data Button
resetBtn?.addEventListener("click", async () => {
  const res = await api.resetDemo();
  appState = res.state;
  uiState.basket = [];
  uiState.requestedRestockIds = [];
  uiState.pickupFeedback = "";
  uiState.printFeedback = "";
  uiState.counterPin = "";
  uiState.counterFeedback = null;
  renderAll();
});

// Bootstrap initial state from Python Flask API
(async function init() {
  try {
    appState = await api.getState();
    renderAll();
  } catch (err) {
    workspaceRoot.innerHTML = `<div class="notice notice-apricot">Failed to load Smart Tuck Shop Portal from Python backend: ${err.message}</div>`;
  }
})();
