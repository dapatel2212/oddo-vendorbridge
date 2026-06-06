"""
Invoice model — generated from purchase orders.
Auto invoice_number, auto-computes GST (18%) + total on save.
"""

from django.conf import settings
from django.db import models
from django.utils import timezone
from decimal import Decimal


GST_RATE = Decimal('18.00')  # 18% GST


def generate_invoice_number():
    """INV-YYYY-NNNN sequential per year."""
    year = timezone.now().strftime('%Y')
    prefix = f'INV-{year}-'
    last = Invoice.objects.filter(
        invoice_number__startswith=prefix
    ).order_by('-invoice_number').first()
    if last:
        seq = int(last.invoice_number.split('-')[-1]) + 1
    else:
        seq = 1
    return f'{prefix}{seq:04d}'


class Invoice(models.Model):
    """Invoice generated from a purchase order."""

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending Payment'
        SENT = 'sent', 'Sent'
        PAID = 'paid', 'Paid'
        OVERDUE = 'overdue', 'Overdue'
        CANCELLED = 'cancelled', 'Cancelled'

    invoice_number = models.CharField(max_length=20, unique=True, editable=False)
    purchase_order = models.OneToOneField(
        'PurchaseOrder',
        on_delete=models.CASCADE,
        related_name='invoice',
    )
    vendor = models.ForeignKey(
        'Vendor',
        on_delete=models.CASCADE,
        related_name='invoices',
    )
    subtotal = models.DecimalField(
        max_digits=15, decimal_places=2, default=Decimal('0.00'),
    )
    gst_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=GST_RATE,
    )
    gst_amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=Decimal('0.00'),
        editable=False,
    )
    total_amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=Decimal('0.00'),
        editable=False,
    )
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING,
    )
    invoice_date = models.DateField(auto_now_add=True)
    due_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    email_sent_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='invoices_created',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'invoices'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            self.invoice_number = generate_invoice_number()
        # Compute GST + total
        self.gst_amount = (
            self.subtotal * self.gst_percent / Decimal('100')
        ).quantize(Decimal('0.01'))
        self.total_amount = (self.subtotal + self.gst_amount).quantize(Decimal('0.01'))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.invoice_number} — ₹{self.total_amount}"
