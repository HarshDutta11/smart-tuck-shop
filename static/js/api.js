/**
 * Thin API client talking to the Python Flask backend.
 */

async function requestJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export const api = {
  getState: () => requestJson("/api/state"),
  resetDemo: () => requestJson("/api/reset", { method: "POST" }),
  updateSettings: (patch) =>
    requestJson("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),
  updateInventory: (id, patch) =>
    requestJson(`/api/inventory/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),
  requestRestock: (id) =>
    requestJson(`/api/inventory/${encodeURIComponent(id)}/request-restock`, {
      method: "POST",
    }),
  recordSearchMiss: (term) =>
    requestJson("/api/search-miss", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ term }),
    }),
  createPickupOrder: (payload) =>
    requestJson("/api/pickup-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  parsePdf: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return requestJson("/api/parse-pdf", {
      method: "POST",
      body: formData,
    });
  },
  createPrintJob: (payload) =>
    requestJson("/api/print-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  payPrintJob: (jobId) =>
    requestJson(`/api/print-jobs/${encodeURIComponent(jobId)}/pay`, {
      method: "POST",
    }),
  releasePin: (pin) =>
    requestJson("/api/print-jobs/release", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    }),
  completeStaffJob: (jobId) =>
    requestJson(`/api/print-jobs/${encodeURIComponent(jobId)}/complete-staff`, {
      method: "POST",
    }),
};
