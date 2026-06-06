"""
Purchase Order model — generated from approved quotations.
Auto po_number: PO-YYYY-NNNN
"""

from django.conf import settings
from django.db import models
from django.utils import timezone
from decimal import Decimal


def generate_po_number():
    """PO-YYYY-NNNN sequential per year."""
    year = timezone.now().strftime('%Y')
    prefix = f'PO-{year}-'
    last = PurchaseOrder.objects.filter(
        po_number__startswith=prefix
    ).order_by('-po_number').first()
    if last:
        seq = int(last.po_number.split('-')[-1]) + 1
    else:
        seq = 1
    return f'{prefix}{seq:04d}'


class PurchaseOrder(models.Model):
    """Official purchase order generated after approval."""

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        ISSUED = 'issued', 'Issued'
        COMPLETED = 'completed', 'Completed'
        CANCELLED = 'cancelled', 'Cancelled'

    po_number = models.CharField(max_length=20, unique=True, editable=False)
    approval = models.OneToOneField(
        'Approval',
        on_delete=models.CASCADE,
        related_name='purchase_order',
    )
    vendor = models.ForeignKey(
        'Vendor',
        on_delete=models.CASCADE,
        related_name='purchase_orders',
    )
    rfq = models.ForeignKey(
        'RFQ',
        on_delete=models.CASCADE,
        related_name='purchase_orders',
    )
    total_amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=Decimal('0.00'),
    )
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    po_date = models.DateField(auto_now_add=True)
    delivery_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='pos_created',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'purchase_orders'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.po_number:
            self.po_number = generate_po_number()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.po_number} — {self.vendor.company_name}"
