"""
Custom User model for VendorBridge.
Email as USERNAME_FIELD, role-based access control.
"""

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom user with role-based access.
    Email is the login field. Username kept for Django compat but auto-set.
    """

    class Role(models.TextChoices):
        ADMIN = 'admin', 'Admin'
        OFFICER = 'officer', 'Procurement Officer'
        APPROVER = 'approver', 'Manager / Approver'
        VENDOR = 'vendor', 'Vendor'

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.OFFICER,
    )
    phone = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=100, blank=True)
    photo = models.ImageField(upload_to='user_photos/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    class Meta:
        db_table = 'users'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_full_name()} ({self.get_role_display()})"

    @property
    def is_admin_user(self):
        return self.role == self.Role.ADMIN

    @property
    def is_officer(self):
        return self.role == self.Role.OFFICER

    @property
    def is_approver(self):
        return self.role == self.Role.APPROVER

    @property
    def is_vendor_user(self):
        return self.role == self.Role.VENDOR
