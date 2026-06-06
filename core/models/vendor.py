"""
Vendor model — supplier/vendor company records.
"""

from django.conf import settings
from django.db import models


class Vendor(models.Model):
    """
    Vendor/supplier registered in the system.
    Linked to a User account with role=VENDOR.
    """

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        ACTIVE = 'active', 'Active'
        BLOCKED = 'blocked', 'Blocked'

    class Category(models.TextChoices):
        IT_HARDWARE = 'it_hardware', 'IT Hardware'
        FURNITURE = 'furniture', 'Furniture'
        STATIONERY = 'stationery', 'Stationery'
        LOGISTICS = 'logistics', 'Logistics'
        RAW_MATERIALS = 'raw_materials', 'Raw Materials'
        SERVICES = 'services', 'Services'
        OTHER = 'other', 'Other'

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='vendor_profile',
        null=True,
        blank=True,
        help_text='Linked user account (role=vendor)',
    )
    company_name = models.CharField(max_length=255)
    gst_number = models.CharField(max_length=15, unique=True)
    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.OTHER,
    )
    contact_person = models.CharField(max_length=150, blank=True)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, default='India')
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
    )
    rating = models.DecimalField(
        max_digits=3, decimal_places=2,
        default=0.00,
        help_text='Average vendor rating 0-5',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='vendors_created',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'vendors'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.company_name} ({self.get_status_display()})"
