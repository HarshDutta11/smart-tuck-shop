"""Pure-Python PDF page estimation and campus A4 print pricing utilities."""

import re
from typing import Dict, Tuple

# Campus A4 Self-Print rates in INR (₹)
SELF_PRINT_RATES = {
    "a4_bw": {
        "label": "A4 B&W",
        "printer": "HP LaserJet Pro M404dn (B&W)",
        "single_per_page": 2.0,
        "double_per_page": 1.5,
    },
    "a4_color": {
        "label": "A4 Color",
        "printer": "Epson EcoTank L3250 (Color)",
        "single_per_page": 8.0,
        "double_per_page": 7.0,
    },
}

# Staff-routed custom print base rates in INR (₹)
STAFF_CUSTOM_TYPES = {
    "spiral_binding": {
        "label": "Spiral Binding + A4 Print",
        "single_per_page": 2.0,
        "double_per_page": 1.5,
        "finishing_fee": 35.0,
    },
    "a3_poster": {
        "label": "A3 Chart / Poster Color",
        "single_per_page": 30.0,
        "double_per_page": 30.0,
        "finishing_fee": 0.0,
    },
    "legal_sheet": {
        "label": "Legal / Bond Paper Print",
        "single_per_page": 5.0,
        "double_per_page": 4.0,
        "finishing_fee": 10.0,
    },
    "bulk_custom": {
        "label": "Bulk Print (>60 pages) / Thermal Bind",
        "single_per_page": 1.5,
        "double_per_page": 1.25,
        "finishing_fee": 45.0,
    },
}


def estimate_pdf_pages(raw_bytes: bytes) -> Tuple[int, str]:
    """
    Estimate page count from raw PDF bytes using standard PDF dictionary markers.
    Returns (page_count, detection_method).
    """
    if not raw_bytes:
        return 1, "default"

    # Look for explicit /Type /Pages ... /Count N entries (take max top-level page tree count)
    count_matches = re.findall(rb"/Type\s*/Pages\b[^>]*?/Count\s+(\d+)", raw_bytes, flags=re.DOTALL)
    if count_matches:
        counts = [int(c) for c in count_matches if int(c) > 0]
        if counts:
            return max(counts), "pdf-pages-tree"

    # Fallback: count individual /Type /Page objects (excluding /Pages)
    page_matches = re.findall(rb"/Type\s*/Page\b(?!s)", raw_bytes)
    if page_matches:
        return len(page_matches), "pdf-page-objects"

    # Fallback: general /Count N near trailer/catalog
    any_counts = re.findall(rb"/Count\s+(\d+)", raw_bytes)
    if any_counts:
        valid = [int(c) for c in any_counts if 0 < int(c) <= 1000]
        if valid:
            return max(valid), "pdf-count-fallback"

    return 1, "fallback-single"


def calculate_print_quote(
    mode: str,
    pages: int,
    copies: int,
    sides: str = "single",
    custom_type: str = "spiral_binding",
) -> Dict[str, object]:
    """
    Compute exact INR print quote and routing decision.
    Only normal A4 B&W and A4 Color jobs (<= 60 total pages) qualify for self-print PIN release.
    """
    safe_pages = max(1, min(int(pages), 500))
    safe_copies = max(1, min(int(copies), 50))
    total_impressions = safe_pages * safe_copies

    if mode in SELF_PRINT_RATES:
        rate_cfg = SELF_PRINT_RATES[mode]
        unit_rate = (
            rate_cfg["double_per_page"] if sides == "double" else rate_cfg["single_per_page"]
        )
        total_amount = round(total_impressions * unit_rate, 2)
        # Keep whole rupee if .0, otherwise 2 decimals
        if total_amount.is_integer():
            total_amount = int(total_amount)

        # Auto-escalate very large A4 batches (> 60 sheets) to staff counter
        auto_eligible = total_impressions <= 60
        return {
            "route": "self_print" if auto_eligible else "staff_counter",
            "auto_eligible": auto_eligible,
            "format_label": rate_cfg["label"],
            "printer_name": rate_cfg["printer"] if auto_eligible else "Staff Counter Desk",
            "unit_rate": unit_rate,
            "finishing_fee": 0,
            "total_impressions": total_impressions,
            "amount_inr": total_amount,
            "reason": (
                "Eligible for 4-digit PIN self-print release"
                if auto_eligible
                else "Bulk job (>60 pages) routed to tuck shop staff"
            ),
        }

    custom_cfg = STAFF_CUSTOM_TYPES.get(custom_type, STAFF_CUSTOM_TYPES["spiral_binding"])
    unit_rate = (
        custom_cfg["double_per_page"] if sides == "double" else custom_cfg["single_per_page"]
    )
    finishing = custom_cfg["finishing_fee"] * safe_copies
    total_amount = round(total_impressions * unit_rate + finishing, 2)
    if total_amount.is_integer():
        total_amount = int(total_amount)

    return {
        "route": "staff_counter",
        "auto_eligible": False,
        "format_label": custom_cfg["label"],
        "printer_name": "Staff Counter Desk",
        "unit_rate": unit_rate,
        "finishing_fee": finishing,
        "total_impressions": total_impressions,
        "amount_inr": total_amount,
        "reason": "Custom format / binding routed to tuck shop staff (not auto-printed)",
    }
