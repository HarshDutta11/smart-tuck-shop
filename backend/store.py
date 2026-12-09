"""Thread-safe JSON-backed state store for Smart Tuck Shop Portal."""

import json
import os
import random
import threading
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from backend.pdf_utils import calculate_print_quote
from backend.seed import get_seed_state


class TuckShopStore:
    """Manages persistent shop inventory, print queue, PIN releases, and demand metrics."""

    def __init__(self, data_path: str) -> None:
        self.data_path = data_path
        self._lock = threading.Lock()
        os.makedirs(os.path.dirname(self.data_path), exist_ok=True)
        if not os.path.exists(self.data_path):
            self._write_state(get_seed_state())

    def _read_state(self) -> Dict[str, Any]:
        with open(self.data_path, "r", encoding="utf-8") as fh:
            return json.load(fh)

    def _write_state(self, state: Dict[str, Any]) -> None:
        tmp_path = f"{self.data_path}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as fh:
            json.dump(state, fh, indent=2, ensure_ascii=False)
        os.replace(tmp_path, self.data_path)

    @staticmethod
    def _now_label() -> str:
        return datetime.now().strftime("%I:%M %p").lstrip("0")

    @staticmethod
    def _derive_status(stock: int, requested_status: Optional[str] = None) -> str:
        if requested_status in {"In Stock", "Low Stock", "Out of Stock"}:
            return requested_status
        if stock <= 0:
            return "Out of Stock"
        if stock <= 6:
            return "Low Stock"
        return "In Stock"

    def _generate_unique_pin(self, existing_jobs: List[Dict[str, Any]]) -> str:
        used = {job.get("pin") for job in existing_jobs if job.get("pin")}
        for _ in range(100):
            candidate = f"{random.randint(1000, 9999)}"
            if candidate not in used:
                return candidate
        return f"{random.randint(1000, 9999)}"

    def get_state(self) -> Dict[str, Any]:
        with self._lock:
            return self._read_state()

    def reset_state(self) -> Dict[str, Any]:
        with self._lock:
            fresh = get_seed_state()
            self._write_state(fresh)
            return fresh

    def update_settings(self, patch: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            state = self._read_state()
            settings = state["settings"]

            if "print_bridge_online" in patch:
                settings["print_bridge_online"] = bool(patch["print_bridge_online"])

            if "active_window_override" in patch:
                val = str(patch["active_window_override"])
                if val in {"morning", "lunch", "afternoon", "closed"}:
                    settings["active_window_override"] = val

            self._write_state(state)
            return state

    def update_inventory_item(
        self, item_id: str, patch: Dict[str, Any]
    ) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
        with self._lock:
            state = self._read_state()
            target = next((i for i in state["inventory"] if i["id"] == item_id), None)
            if not target:
                return None, "Inventory item not found."

            if "price" in patch:
                try:
                    price = float(patch["price"])
                    if price < 1:
                        return None, "Price must be at least ₹1."
                    target["price"] = int(price) if price.is_integer() else round(price, 2)
                except (TypeError, ValueError):
                    return None, "Invalid price value."

            if "restock_eta" in patch:
                eta = str(patch["restock_eta"]).strip()
                target["restock_eta"] = eta or "TBD"

            if "stock" in patch:
                try:
                    stock = max(0, int(patch["stock"]))
                    target["stock"] = stock
                    if "status" not in patch:
                        target["status"] = self._derive_status(stock)
                except (TypeError, ValueError):
                    return None, "Invalid stock quantity."

            if "status" in patch and patch["status"] in {"In Stock", "Low Stock", "Out of Stock"}:
                new_status = patch["status"]
                target["status"] = new_status
                # Keep stock count sensible when toggled via one-click owner buttons
                if new_status == "Out of Stock":
                    target["stock"] = 0
                    if target["restock_eta"] == "Stocked today":
                        target["restock_eta"] = "Restocking Tomorrow, 10:00 AM"
                elif new_status == "Low Stock":
                    if target["stock"] == 0 or target["stock"] > 6:
                        target["stock"] = 4
                    if target["restock_eta"] == "Stocked today":
                        target["restock_eta"] = "Restocking Today, 4:30 PM"
                elif new_status == "In Stock":
                    if target["stock"] <= 6:
                        target["stock"] = 20
                    target["restock_eta"] = "Stocked today"

            self._write_state(state)
            return state, None

    def request_restock(self, item_id: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
        with self._lock:
            state = self._read_state()
            target = next((i for i in state["inventory"] if i["id"] == item_id), None)
            if not target:
                return None, "Item not found."

            target["restock_requests"] = int(target.get("restock_requests", 0)) + 1
            target["demand_score"] = int(target.get("demand_score", 0)) + 1

            # Mirror into search_misses list if item is out of stock so owner sees unified demand
            if target["status"] == "Out of Stock":
                short_name = target["name"].split("(")[0].strip()
                existing = next(
                    (m for m in state["search_misses"] if m["term"].lower() == short_name.lower()),
                    None,
                )
                if existing:
                    existing["count"] += 1
                    existing["last_seen"] = self._now_label()
                else:
                    state["search_misses"].insert(
                        0,
                        {"term": short_name, "count": 1, "last_seen": self._now_label()},
                    )

            self._write_state(state)
            return state, None

    def record_search_miss(self, term: str) -> Dict[str, Any]:
        clean = str(term).strip()
        with self._lock:
            state = self._read_state()
            if len(clean) >= 2:
                existing = next(
                    (m for m in state["search_misses"] if m["term"].lower() == clean.lower()),
                    None,
                )
                if existing:
                    existing["count"] += 1
                    existing["last_seen"] = self._now_label()
                else:
                    state["search_misses"].insert(
                        0,
                        {"term": clean[:48], "count": 1, "last_seen": self._now_label()},
                    )
                state["search_misses"].sort(key=lambda x: x["count"], reverse=True)
                state["search_misses"] = state["search_misses"][:10]
                self._write_state(state)
            return state

    def create_pickup_order(
        self, student_name: str, items_payload: List[Dict[str, Any]], payment_method: str
    ) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]], Optional[str]]:
        if not items_payload:
            return None, None, "Pickup basket is empty."

        with self._lock:
            state = self._read_state()
            order_items = []
            total = 0

            for entry in items_payload:
                item_id = entry.get("id")
                qty = max(1, int(entry.get("qty", 1)))
                inv_item = next((i for i in state["inventory"] if i["id"] == item_id), None)
                if not inv_item:
                    return None, None, "One or more items no longer exist."
                if inv_item["status"] == "Out of Stock" or inv_item["stock"] <= 0:
                    return None, None, f"'{inv_item['name']}' is out of stock."
                if qty > inv_item["stock"]:
                    return (
                        None,
                        None,
                        f"Only {inv_item['stock']} units left for '{inv_item['name']}'.",
                    )

                inv_item["stock"] -= qty
                inv_item["demand_score"] = int(inv_item.get("demand_score", 0)) + qty * 2
                if inv_item["stock"] == 0:
                    inv_item["status"] = "Out of Stock"
                    inv_item["restock_eta"] = "Restocking Tomorrow, 10:00 AM"
                elif inv_item["stock"] <= 6 and inv_item["status"] == "In Stock":
                    inv_item["status"] = "Low Stock"
                    inv_item["restock_eta"] = "Restocking Today, 4:30 PM"

                line_total = round(inv_item["price"] * qty, 2)
                total += line_total
                order_items.append(
                    {
                        "id": inv_item["id"],
                        "name": inv_item["name"],
                        "qty": qty,
                        "price": inv_item["price"],
                    }
                )

            pickup_num = state["counters"]["next_pickup_num"]
            state["counters"]["next_pickup_num"] += 1
            order = {
                "id": f"PK-{pickup_num}",
                "student_name": (student_name or "Campus Student").strip()[:48],
                "items": order_items,
                "total_inr": int(total) if float(total).is_integer() else round(total, 2),
                "payment_method": "UPI Paid" if payment_method == "upi" else "Pay at Counter",
                "status": "Ready at Counter",
                "created_at": self._now_label(),
            }
            state["pickup_orders"].insert(0, order)
            self._write_state(state)
            return state, order, None

    def create_print_job(
        self, payload: Dict[str, Any]
    ) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]], Optional[str]]:
        mode = str(payload.get("mode", "a4_bw"))
        sides = str(payload.get("sides", "single"))
        custom_type = str(payload.get("custom_type", "spiral_binding"))
        pages = max(1, min(int(payload.get("pages", 1)), 500))
        copies = max(1, min(int(payload.get("copies", 1)), 50))
        file_name = str(payload.get("file_name") or "Class_Notes.pdf").strip()[:72]
        student_name = str(payload.get("student_name") or "Campus Student").strip()[:48]
        notes = str(payload.get("notes") or "").strip()[:120]
        pay_now = bool(payload.get("pay_now", False))

        quote = calculate_print_quote(
            mode=mode,
            pages=pages,
            copies=copies,
            sides=sides,
            custom_type=custom_type,
        )

        with self._lock:
            state = self._read_state()
            job_num = state["counters"]["next_job_num"]
            state["counters"]["next_job_num"] += 1
            token = f"PRT-{job_num}"

            if quote["route"] == "staff_counter":
                status = "Routed to Staff"
                pin = None
                paid = pay_now
                job_note = notes or quote["reason"]
            else:
                pin = self._generate_unique_pin(state["print_jobs"])
                paid = pay_now
                status = "Paid - Ready for PIN" if paid else "Locked - Unpaid"
                job_note = (
                    "Self-print ready at counter PC"
                    if paid
                    else "PIN stays locked until UPI payment completes"
                )

            job = {
                "id": f"job-{job_num}",
                "token": token,
                "student_name": student_name,
                "file_name": file_name,
                "mode": mode,
                "format_label": quote["format_label"],
                "sides": sides,
                "pages": pages,
                "copies": copies,
                "amount_inr": quote["amount_inr"],
                "route": quote["route"],
                "status": status,
                "pin": pin,
                "paid": paid,
                "printer_name": quote["printer_name"],
                "created_at": self._now_label(),
                "released_at": None,
                "notes": job_note,
            }
            state["print_jobs"].insert(0, job)

            if quote["route"] == "staff_counter":
                log_num = state["counters"]["next_log_num"]
                state["counters"]["next_log_num"] += 1
                state["printer_logs"].insert(
                    0,
                    {
                        "id": f"log-{log_num}",
                        "timestamp": self._now_label(),
                        "token": token,
                        "pin": "—",
                        "file_name": file_name,
                        "format_label": quote["format_label"],
                        "routing": "Assigned to Tuck Shop Staff",
                        "printer_name": "Staff Counter Desk",
                        "pages_summary": f"{pages} pages × {copies} cop{'y' if copies == 1 else 'ies'}",
                        "outcome": "Queued at Staff Desk",
                    },
                )

            self._write_state(state)
            return state, job, None

    def pay_print_job(self, job_id: str) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]], Optional[str]]:
        with self._lock:
            state = self._read_state()
            job = next((j for j in state["print_jobs"] if j["id"] == job_id), None)
            if not job:
                return None, None, "Print job not found."

            if job["paid"] and job["status"] != "Locked - Unpaid":
                return state, job, None

            job["paid"] = True
            if job["route"] == "self_print":
                if not job.get("pin"):
                    job["pin"] = self._generate_unique_pin(state["print_jobs"])
                job["status"] = "Paid - Ready for PIN"
                job["notes"] = "UPI verified · Enter 4-digit PIN at Counter Terminal"
            else:
                job["status"] = "Routed to Staff"

            self._write_state(state)
            return state, job, None

    def release_pin(self, pin_code: str) -> Tuple[Optional[Dict[str, Any]], Dict[str, Any], int]:
        clean_pin = str(pin_code or "").strip()
        if not clean_pin.isdigit() or len(clean_pin) != 4:
            return None, {"ok": False, "code": "invalid_format", "message": "Enter a valid 4-digit numeric PIN."}, 400

        with self._lock:
            state = self._read_state()
            job = next((j for j in state["print_jobs"] if j.get("pin") == clean_pin), None)
            if not job:
                return (
                    state,
                    {
                        "ok": False,
                        "code": "not_found",
                        "message": f"No print job matches PIN {clean_pin}. Check the student's token slip.",
                    },
                    404,
                )

            if not job["paid"] or job["status"] == "Locked - Unpaid":
                return (
                    state,
                    {
                        "ok": False,
                        "code": "unpaid_locked",
                        "job": job,
                        "message": f"Job {job['token']} is Locked - Unpaid (₹{job['amount_inr']}). Complete UPI payment first.",
                    },
                    402,
                )

            if job["route"] == "staff_counter" or job["status"] == "Routed to Staff":
                return (
                    state,
                    {
                        "ok": False,
                        "code": "staff_routed",
                        "job": job,
                        "message": f"Job {job['token']} is routed to Tuck Shop Staff ({job['format_label']}). Print manually at counter.",
                    },
                    409,
                )

            if job["status"] == "Auto-Printed A4":
                return (
                    state,
                    {
                        "ok": False,
                        "code": "already_printed",
                        "job": job,
                        "message": f"PIN {clean_pin} ({job['token']}) was already released to {job['printer_name']} at {job.get('released_at')}.",
                    },
                    409,
                )

            if not state["settings"].get("print_bridge_online", True):
                return (
                    state,
                    {
                        "ok": False,
                        "code": "bridge_offline",
                        "job": job,
                        "message": "PC Print Bridge is currently OFFLINE. Enable the bridge from Shop Owner Dashboard to spool A4 jobs.",
                    },
                    503,
                )

            now_str = self._now_label()
            job["status"] = "Auto-Printed A4"
            job["released_at"] = now_str
            job["notes"] = f"Auto-released via PIN {clean_pin} to {job['printer_name']}"

            log_num = state["counters"]["next_log_num"]
            state["counters"]["next_log_num"] += 1
            sides_label = "Double" if job["sides"] == "double" else "Single"
            log_entry = {
                "id": f"log-{log_num}",
                "timestamp": now_str,
                "token": job["token"],
                "pin": clean_pin,
                "file_name": job["file_name"],
                "format_label": f"{job['format_label']} ({sides_label})",
                "routing": "Auto-Routed to USB Printer",
                "printer_name": job["printer_name"],
                "pages_summary": f"{job['pages']} pages × {job['copies']} cop{'y' if job['copies'] == 1 else 'ies'}",
                "outcome": "Printing / Released to Printer",
            }
            state["printer_logs"].insert(0, log_entry)
            self._write_state(state)

            return (
                state,
                {
                    "ok": True,
                    "code": "released",
                    "job": job,
                    "log": log_entry,
                    "message": f"PIN {clean_pin} verified! Spooling {job['file_name']} to {job['printer_name']}.",
                },
                200,
            )

    def complete_staff_job(self, job_id: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
        with self._lock:
            state = self._read_state()
            job = next((j for j in state["print_jobs"] if j["id"] == job_id), None)
            if not job:
                return None, "Print job not found."

            now_str = self._now_label()
            job["paid"] = True
            job["released_at"] = now_str
            job["notes"] = f"Completed by staff at {now_str}"
            if job["route"] == "staff_counter":
                job["status"] = "Staff Printed & Ready"

            log_num = state["counters"]["next_log_num"]
            state["counters"]["next_log_num"] += 1
            state["printer_logs"].insert(
                0,
                {
                    "id": f"log-{log_num}",
                    "timestamp": now_str,
                    "token": job["token"],
                    "pin": "—",
                    "file_name": job["file_name"],
                    "format_label": job["format_label"],
                    "routing": "Assigned to Tuck Shop Staff",
                    "printer_name": "Staff Counter Desk",
                    "pages_summary": f"{job['pages']} pages × {job['copies']} cop{'y' if job['copies'] == 1 else 'ies'}",
                    "outcome": "Staff Completed",
                },
            )
            self._write_state(state)
            return state, None
