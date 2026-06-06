"""
Activity Log — audit trail for all procurement actions.
"""

from django.conf import settings
from django.db import models


class ActivityLog(models.Model):
    """Tracks every significant action across the system."""

    class EntityType(models.TextChoices):
        USER = 'user', 'User'
        VENDOR = 'vendor', 'Vendor'
        RFQ = 'rfq', 'RFQ'
        QUOTATION = 'quotation', 'Quotation'
        APPROVAL = 'approval', 'Approval'
        PURCHASE_ORDER = 'purchase_order', 'Purchase Order'
        INVOICE = 'invoice', 'Invoice'

    class Action(models.TextChoices):
        CREATED = 'created', 'Created'
        UPDATED = 'updated', 'Updated'
        DELETED = 'deleted', 'Deleted'
        SUBMITTED = 'submitted', 'Submitted'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
        PUBLISHED = 'published', 'Published'
        CANCELLED = 'cancelled', 'Cancelled'
        ISSUED = 'issued', 'Issued'
        PAID = 'paid', 'Paid'
        EMAILED = 'emailed', 'Emailed'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='activity_logs',
    )
    entity_type = models.CharField(
        max_length=20,
        choices=EntityType.choices,
    )
    entity_id = models.PositiveIntegerField()
    action = models.CharField(
        max_length=15,
        choices=Action.choices,
    )
    description = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'activity_logs'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['entity_type', 'entity_id']),
            models.Index(fields=['-timestamp']),
        ]

    def __str__(self):
        return f"[{self.timestamp}] {self.user} {self.get_action_display()} {self.get_entity_type_display()} #{self.entity_id}"
