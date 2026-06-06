"""
Purchase Order utility functions.
"""

from django.db import transaction
from core.models import PurchaseOrder, Quotation, ActivityLog

@transaction.atomic
def create_purchase_order(approval, user):
    """
    Auto-generates a Purchase Order from an approved quotation.
    """
    quotation = approval.quotation

    po = PurchaseOrder.objects.create(
        approval=approval,
        vendor=quotation.vendor,
        rfq=quotation.rfq,
        total_amount=quotation.total_amount,
        status=PurchaseOrder.Status.DRAFT,
        notes=f"Auto-generated from Approved Quotation #{quotation.id}",
        created_by=user,
    )

    ActivityLog.objects.create(
        user=user,
        entity_type=ActivityLog.EntityType.PURCHASE_ORDER,
        entity_id=po.id,
        action=ActivityLog.Action.CREATED,
        description=f"Purchase Order auto-generated: {po.po_number} for Vendor {quotation.vendor.company_name}",
    )

    return po
