# Smart Tuck Shop Portal

A responsive, Python-powered web application for a college stationery and printing shop, built with **Flask**, modular vanilla **ES6 JavaScript**, and a boutique editorial aesthetic.

## Quick Start (Local Python 3)

```powershell
# Install Flask
pip install -r requirements.txt

# Start the Smart Tuck Shop Portal server
python app.py
```

Open **http://127.0.0.1:5000** in your browser.

## Deploy to GitHub & Vercel

1. **Push to GitHub:**
   ```powershell
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
2. **Import into Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
   - Vercel automatically detects `vercel.json` + `app.py` (`@vercel/python`) and `requirements.txt` — click **Deploy**.
   - Note: On Vercel's serverless filesystem, `app.py` automatically writes runtime JSON state to `/tmp/smart_tuck_shop_state.json` (ephemeral across cold starts). For permanent multi-user cloud persistence, connect an external database (e.g., Postgres / Supabase / Redis).

## Single-PC Demo Flow

1. **Student Portal**
   - **Stationery & Tuck Stock:** Search/filter campus stationery & hostel/sports items (`₹ INR`), view `In Stock` / `Low Stock` / `Out of Stock` badges and restock ETAs, request restocks on unavailable items, and submit a pre-order pickup list.
   - **A4 Self-Print Desk:** Upload a PDF (page count inspected by `backend/pdf_utils.py`) or enter pages/copies for **A4 B&W** (`₹2/pg` single, `₹1.50/pg` double) or **A4 Color** (`₹8/pg` single, `₹7/pg` double). Simulated UPI payment unlocks a **4-digit release PIN**. Non-A4, binding, chart/poster, or bulk (>60 pages) jobs route automatically to **Tuck Shop Staff**.
2. **Counter PIN Release**
   - Enter any paid 4-digit PIN (e.g. `4829` or `7315`, or test unpaid `9064`) on the simulated PC + USB Printer Bridge terminal to spool A4 jobs into the live **Printing / Released to Printer** log.
3. **Shop Owner Dashboard**
   - Monitor the **Live Print Queue**, toggle the **PC Print Bridge** online/offline, update inventory availability/prices/restock ETAs in one click, and inspect **High-Demand Items**, **Out-of-Stock Requests**, and **Busy Print & Pickup Windows**.

## Customization

- **Inventory, Timings & Seed Data:** Edit `backend/seed.py`.
- **Print Rates & Custom Staff Options:** Edit `SELF_PRINT_RATES` and `STAFF_CUSTOM_TYPES` in `backend/pdf_utils.py`.
- **Persisted Runtime State:** Stored locally in `data/shop_state.json` (click **Reset Demo Data** in the footer anytime to restore defaults).
