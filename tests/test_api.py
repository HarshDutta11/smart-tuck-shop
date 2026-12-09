"""API & business-logic verification suite for Smart Tuck Shop Portal."""

import io
import unittest

from app import app


class TuckShopApiTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.client.post("/api/reset")

    def tearDown(self):
        self.client.post("/api/reset")

    def test_index_and_initial_state(self):
        res_html = self.client.get("/")
        self.assertEqual(res_html.status_code, 200)
        self.assertIn(b"Smart Tuck Shop Portal", res_html.data)

        res_state = self.client.get("/api/state")
        self.assertEqual(res_state.status_code, 200)
        state = res_state.get_json()
        self.assertEqual(len(state["inventory"]), 15)
        self.assertEqual(len(state["print_jobs"]), 5)
        categories = {item["category"] for item in state["inventory"]}
        self.assertNotIn("Snacks & Basics", categories)
        self.assertIn("Hostel & Sports", categories)

    def test_pdf_page_detection(self):
        fake_pdf = b"%PDF-1.4\n1 0 obj\n<< /Type /Pages /Count 12 >>\nendobj\n%%EOF"
        res = self.client.post(
            "/api/parse-pdf",
            data={"file": (io.BytesIO(fake_pdf), "notes.pdf")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["pages"], 12)

    def test_unpaid_lock_then_upi_unlock_and_pin_release(self):
        res_create = self.client.post(
            "/api/print-jobs",
            json={"mode": "a4_bw", "pages": 5, "copies": 1, "sides": "single", "pay_now": False},
        )
        self.assertEqual(res_create.status_code, 201)
        job = res_create.get_json()["job"]
        self.assertEqual(job["status"], "Locked - Unpaid")
        self.assertEqual(job["amount_inr"], 10)

        # Unpaid job cannot be released at counter
        res_blocked = self.client.post("/api/print-jobs/release", json={"pin": job["pin"]})
        self.assertEqual(res_blocked.status_code, 402)

        # Pay via UPI -> unlocks PIN
        res_pay = self.client.post(f"/api/print-jobs/{job['id']}/pay")
        self.assertEqual(res_pay.status_code, 200)
        self.assertEqual(res_pay.get_json()["job"]["status"], "Paid - Ready for PIN")

        # Release via Counter PIN terminal
        res_release = self.client.post("/api/print-jobs/release", json={"pin": job["pin"]})
        self.assertEqual(res_release.status_code, 200)
        self.assertEqual(res_release.get_json()["job"]["status"], "Auto-Printed A4")

    def test_staff_custom_routing(self):
        res = self.client.post(
            "/api/print-jobs",
            json={"mode": "staff_custom", "custom_type": "a3_poster", "pages": 2, "copies": 1, "pay_now": True},
        )
        self.assertEqual(res.status_code, 201)
        job = res.get_json()["job"]
        self.assertEqual(job["status"], "Routed to Staff")
        self.assertIsNone(job["pin"])

    def test_single_vs_double_sided_pricing_for_all_modes(self):
        # A4 B&W: 10 pages single = ₹20, double = ₹15
        r1 = self.client.post("/api/print-jobs", json={"mode": "a4_bw", "pages": 10, "copies": 1, "sides": "single"})
        r2 = self.client.post("/api/print-jobs", json={"mode": "a4_bw", "pages": 10, "copies": 1, "sides": "double"})
        self.assertEqual(r1.get_json()["job"]["amount_inr"], 20)
        self.assertEqual(r2.get_json()["job"]["amount_inr"], 15)

        # Spiral Binding + A4 Print: 14p x 16 copies single = ₹1008, double = ₹896
        r3 = self.client.post("/api/print-jobs", json={"mode": "staff_custom", "custom_type": "spiral_binding", "pages": 14, "copies": 16, "sides": "single"})
        r4 = self.client.post("/api/print-jobs", json={"mode": "staff_custom", "custom_type": "spiral_binding", "pages": 14, "copies": 16, "sides": "double"})
        self.assertEqual(r3.get_json()["job"]["amount_inr"], 1008)
        self.assertEqual(r4.get_json()["job"]["amount_inr"], 896)

    def test_pickup_order_and_owner_inventory_control(self):
        res_pickup = self.client.post(
            "/api/pickup-orders",
            json={"student_name": "Riya", "items": [{"id": "itm-101", "qty": 2}], "payment_method": "upi"},
        )
        self.assertEqual(res_pickup.status_code, 201)
        self.assertEqual(res_pickup.get_json()["order"]["total_inr"], 230)

        res_inv = self.client.patch(
            "/api/inventory/itm-101",
            json={"price": 120, "status": "Low Stock", "restock_eta": "Restocking Today, 4:30 PM"},
        )
        self.assertEqual(res_inv.status_code, 200)
        updated = next(i for i in res_inv.get_json()["state"]["inventory"] if i["id"] == "itm-101")
        self.assertEqual(updated["price"], 120)
        self.assertEqual(updated["status"], "Low Stock")


if __name__ == "__main__":
    unittest.main()
