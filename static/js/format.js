/**
 * Formatting, safe HTML escaping, and client-side live quote preview helpers
 * matching backend/pdf_utils.py rates.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  if (Number.isInteger(num)) {
    return `₹${num.toLocaleString("en-IN")}`;
  }
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function computePrintQuote(mode, pages, copies, sides, customType) {
  const safePages = Math.max(1, Math.min(Number(pages) || 1, 500));
  const safeCopies = Math.max(1, Math.min(Number(copies) || 1, 50));
  const totalImpressions = safePages * safeCopies;

  if (mode === "a4_bw" || mode === "a4_color") {
    const isColor = mode === "a4_color";
    const unitRate = isColor
      ? sides === "double" ? 7 : 8
      : sides === "double" ? 1.5 : 2;
    const amount = Math.round(totalImpressions * unitRate * 100) / 100;
    const autoEligible = totalImpressions <= 60;
    return {
      route: autoEligible ? "self_print" : "staff_counter",
      autoEligible,
      formatLabel: isColor ? "A4 Color" : "A4 B&W",
      unitRate,
      finishingFee: 0,
      totalImpressions,
      amountInr: amount,
      reason: autoEligible
        ? "Eligible for 4-digit PIN self-print release"
        : "Bulk job (>60 pages) auto-routed to tuck shop staff",
    };
  }

  const customRates = {
    spiral_binding: { label: "Spiral Binding + A4 Print", singlePerPage: 2, doublePerPage: 1.5, fee: 35 },
    a3_poster: { label: "A3 Chart / Poster Color", singlePerPage: 30, doublePerPage: 30, fee: 0 },
    legal_sheet: { label: "Legal / Bond Paper Print", singlePerPage: 5, doublePerPage: 4, fee: 10 },
    bulk_custom: { label: "Bulk Print (>60 pages) / Thermal Bind", singlePerPage: 1.5, doublePerPage: 1.25, fee: 45 },
  };
  const cfg = customRates[customType] || customRates.spiral_binding;
  const unitRate = sides === "double" ? cfg.doublePerPage : cfg.singlePerPage;
  const finishing = cfg.fee * safeCopies;
  const amount = Math.round((totalImpressions * unitRate + finishing) * 100) / 100;
  return {
    route: "staff_counter",
    autoEligible: false,
    formatLabel: cfg.label,
    unitRate,
    finishingFee: finishing,
    totalImpressions,
    amountInr: amount,
    reason: "Non-A4 / binding / custom prints go to tuck shop staff (no auto-print)",
  };
}

export function statusPillClass(status) {
  switch (status) {
    case "In Stock":
    case "Paid - Ready for PIN":
    case "Auto-Printed A4":
    case "Staff Printed & Ready":
      return "pill-sage";
    case "Low Stock":
    case "Routed to Staff":
      return "pill-butter";
    case "Out of Stock":
      return "pill-apricot";
    case "Locked - Unpaid":
      return "pill-apricot";
    default:
      return "pill-neutral";
  }
}
