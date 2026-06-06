"""
Shared helper functions for VendorBridge.
"""

import uuid
from datetime import datetime


def generate_po_number():
    """Generate auto PO number: PO-YYYYMMDD-XXXX"""
    now = datetime.now()
    short_id = uuid.uuid4().hex[:4].upper()
    return f"PO-{now.strftime('%Y%m%d')}-{short_id}"


def generate_invoice_number():
    """Generate auto invoice number: INV-YYYYMMDD-XXXX"""
    now = datetime.now()
    short_id = uuid.uuid4().hex[:4].upper()
    return f"INV-{now.strftime('%Y%m%d')}-{short_id}"


def generate_rfq_number():
    """Generate auto RFQ number: RFQ-YYYYMMDD-XXXX"""
    now = datetime.now()
    short_id = uuid.uuid4().hex[:4].upper()
    return f"RFQ-{now.strftime('%Y%m%d')}-{short_id}"
