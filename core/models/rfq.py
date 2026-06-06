"""
RFQ (Request for Quotation) model + RFQItem line items.
Auto-generates rfq_number on save.
"""

from django.conf import settings
from django.db import models
from django.utils import timezone


def generate_rfq_number():
    """RFQ-YYYYMMDD-NNNN"""
    today = timezone.now().strftime('%Y%m%d')
    prefix = f'RFQ-{today}-'
    last = RFQ.objects.filter(rfq_number__startswith=prefix).order_by('-rfq_number').first()
    if last:
        seq = int(last.rfq_number.split('-')[-1]) + 1
    else:
        seq = 1
    return f'{prefix}{seq:04d}'


class RFQ(models.Model):
    """Request for Quotation — initiates procurement workflow."""

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        PUBLISHED = 'published', 'Published'
        CLOSED = 'closed', 'Closed'
        CANCELLED = 'cancelled', 'Cancelled'

    rfq_number = models.CharField(max_length=30, unique=True, editable=False)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=50, blank=True)
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    deadline = models.DateTimeField()
    vendors = models.ManyToManyField(
        'Vendor',
        related_name='rfqs',
        blank=True,
        help_text='Vendors invited to quote',
    )
    attachment = models.FileField(
        upload_to='rfq_attachments/',
        blank=True,
        null=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='rfqs_created',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'rfqs'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.rfq_number:
            self.rfq_number = generate_rfq_number()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.rfq_number} — {self.title}"


class RFQItem(models.Model):
    """Line item within an RFQ."""

    class Unit(models.TextChoices):
        PIECES = 'pcs', 'Pieces'
        KG = 'kg', 'Kilograms'
        LITERS = 'ltr', 'Liters'
        METERS = 'mtr', 'Meters'
        BOXES = 'box', 'Boxes'
        SETS = 'set', 'Sets'
        UNITS = 'unit', 'Units'

    rfq = models.ForeignKey(
        RFQ,
        on_delete=models.CASCADE,
        related_name='items',
    )
    item_name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    quantity = models.PositiveIntegerField(default=1)
    unit = models.CharField(
        max_length=10,
        choices=Unit.choices,
        default=Unit.PIECES,
    )

    class Meta:
        db_table = 'rfq_items'

    def __str__(self):
        return f"{self.item_name} × {self.quantity} {self.get_unit_display()}"
