"""
Quotation model — vendor response to an RFQ.
QuotationItem auto-computes total_price on save.
"""

from django.db import models
from decimal import Decimal


class Quotation(models.Model):
    """Vendor's quotation submitted against an RFQ."""

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        SUBMITTED = 'submitted', 'Submitted'
        SELECTED = 'selected', 'Selected'
        REJECTED = 'rejected', 'Rejected'

    rfq = models.ForeignKey(
        'RFQ',
        on_delete=models.CASCADE,
        related_name='quotations',
    )
    vendor = models.ForeignKey(
        'Vendor',
        on_delete=models.CASCADE,
        related_name='quotations',
    )
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    delivery_timeline = models.CharField(
        max_length=100,
        blank=True,
        help_text='e.g. "15 days", "2 weeks"',
    )
    notes = models.TextField(blank=True)
    total_amount = models.DecimalField(
        max_digits=15, decimal_places=2, default=Decimal('0.00'),
    )
    submitted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'quotations'
        ordering = ['-created_at']
        unique_together = ['rfq', 'vendor']

    def recalculate_total(self):
        """Sum all QuotationItem total_prices."""
        self.total_amount = sum(
            item.total_price for item in self.items.all()
        )
        self.save(update_fields=['total_amount'])

    def __str__(self):
        return f"Quote by {self.vendor} for {self.rfq.rfq_number}"


class QuotationItem(models.Model):
    """Line item in a quotation — maps to an RFQItem."""

    quotation = models.ForeignKey(
        Quotation,
        on_delete=models.CASCADE,
        related_name='items',
    )
    rfq_item = models.ForeignKey(
        'RFQItem',
        on_delete=models.CASCADE,
        related_name='quote_items',
        null=True,
        blank=True,
    )
    item_name = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    tax_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('0.00'),
    )
    discount_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('0.00'),
    )
    total_price = models.DecimalField(
        max_digits=15, decimal_places=2, default=Decimal('0.00'),
        editable=False,
    )

    class Meta:
        db_table = 'quotation_items'

    def save(self, *args, **kwargs):
        """Auto-compute total_price = (unit_price × qty) - discount + tax."""
        subtotal = self.unit_price * self.quantity
        discount = subtotal * (self.discount_percent / Decimal('100'))
        after_discount = subtotal - discount
        tax = after_discount * (self.tax_percent / Decimal('100'))
        self.total_price = (after_discount + tax).quantize(Decimal('0.01'))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.item_name} — ₹{self.total_price}"
