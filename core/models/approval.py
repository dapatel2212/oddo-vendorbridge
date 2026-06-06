"""
Approval model — tracks approval/rejection of quotations.
OneToOne with Quotation.
"""

from django.conf import settings
from django.db import models


class Approval(models.Model):
    """Approval decision on a quotation."""

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    quotation = models.OneToOneField(
        'Quotation',
        on_delete=models.CASCADE,
        related_name='approval',
    )
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
    )
    remarks = models.TextField(blank=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approvals_given',
    )
    initiated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='approvals_initiated',
    )
    decided_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'approvals'
        ordering = ['-created_at']

    def __str__(self):
        return f"Approval({self.get_status_display()}) — {self.quotation}"
