"""Smart Tuck Shop Portal — Python Flask Application."""

import os
import tempfile
from flask import Flask, jsonify, render_template, request

from backend.pdf_utils import estimate_pdf_pages
from backend.store import TuckShopStore

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def _resolve_data_path() -> str:
    """Use /tmp on read-only serverless platforms (e.g., Vercel), data/ locally."""
    if os.environ.get("SHOP_DATA_PATH"):
        return os.environ["SHOP_DATA_PATH"]
    if os.environ.get("VERCEL"):
        return os.path.join(tempfile.gettempdir(), "smart_tuck_shop_state.json")
    return os.path.join(BASE_DIR, "data", "shop_state.json")


DATA_PATH = _resolve_data_path()

app = Flask(__name__, template_folder="templates", static_folder="static")
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024  # 25 MB max PDF upload

store = TuckShopStore(DATA_PATH)


@app.get("/")
def index():
    """Serve the Smart Tuck Shop Portal single-page workspace."""
    return render_template("index.html")


@app.get("/api/state")
def get_state():
    """Return full shop state (timings, bridge, inventory, print queue, insights)."""
    return jsonify(store.get_state())


@app.post("/api/reset")
def reset_state():
    """Restore demo seed data."""
    return jsonify({"state": store.reset_state()})


@app.patch("/api/settings")
def update_settings():
    """Toggle PC Print Bridge online/offline or switch active shop window for demo."""
    payload = request.get_json(silent=True) or {}
    state = store.update_settings(payload)
    return jsonify({"state": state})


@app.patch("/api/inventory/<item_id>")
def update_inventory(item_id: str):
    """Owner endpoint: update status, stock count, price, or restock ETA."""
    payload = request.get_json(silent=True) or {}
    state, err = store.update_inventory_item(item_id, payload)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"state": state})


@app.post("/api/inventory/<item_id>/request-restock")
def request_restock(item_id: str):
    """Student endpoint: record a restock request on an out-of-stock / low-stock item."""
    state, err = store.request_restock(item_id)
    if err:
        return jsonify({"error": err}), 404
    return jsonify({"state": state})


@app.post("/api/search-miss")
def record_search_miss():
    """Record an unavailable search query so the owner sees demand gaps."""
    payload = request.get_json(silent=True) or {}
    state = store.record_search_miss(payload.get("term", ""))
    return jsonify({"state": state})


@app.post("/api/pickup-orders")
def create_pickup_order():
    """Submit a stationery/tuck pre-order pickup basket."""
    payload = request.get_json(silent=True) or {}
    state, order, err = store.create_pickup_order(
        student_name=payload.get("student_name", ""),
        items_payload=payload.get("items", []),
        payment_method=payload.get("payment_method", "upi"),
    )
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"state": state, "order": order}), 201


@app.post("/api/parse-pdf")
def parse_pdf():
    """Inspect an uploaded PDF in Python and return detected page count."""
    uploaded = request.files.get("file")
    if not uploaded:
        return jsonify({"error": "No PDF file provided."}), 400

    filename = uploaded.filename or "document.pdf"
    if not filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only .pdf files are supported for auto page detection."}), 400

    raw = uploaded.read()
    pages, method = estimate_pdf_pages(raw)
    return jsonify(
        {
            "file_name": filename,
            "size_kb": max(1, round(len(raw) / 1024)),
            "pages": pages,
            "detection_method": method,
        }
    )


@app.post("/api/print-jobs")
def create_print_job():
    """Create a new A4 self-print job (with 4-digit PIN) or staff-routed custom print job."""
    payload = request.get_json(silent=True) or {}
    state, job, err = store.create_print_job(payload)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"state": state, "job": job}), 201


@app.post("/api/print-jobs/<job_id>/pay")
def pay_print_job(job_id: str):
    """Simulate UPI payment completion, unlocking the 4-digit release PIN."""
    state, job, err = store.pay_print_job(job_id)
    if err:
        return jsonify({"error": err}), 404
    return jsonify({"state": state, "job": job})


@app.post("/api/print-jobs/release")
def release_print_pin():
    """Counter PC terminal: verify 4-digit PIN and release A4 job to USB printer bridge."""
    payload = request.get_json(silent=True) or {}
    state, result, status_code = store.release_pin(payload.get("pin", ""))
    if state is not None:
        result["state"] = state
    return jsonify(result), status_code


@app.post("/api/print-jobs/<job_id>/complete-staff")
def complete_staff_job(job_id: str):
    """Shop owner action: mark a staff-routed custom print job as completed."""
    state, err = store.complete_staff_job(job_id)
    if err:
        return jsonify({"error": err}), 404
    return jsonify({"state": state})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=False)
