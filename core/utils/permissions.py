"""
Role-based permission classes for VendorBridge.
Aligned to User.Role: admin, officer, approver, vendor
"""

from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Allow access only to Admin users."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'admin'
        )


class IsOfficer(BasePermission):
    """Allow access only to Procurement Officer users."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'officer'
        )


class IsApprover(BasePermission):
    """Allow access only to Manager / Approver users."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'approver'
        )


class IsVendor(BasePermission):
    """Allow access only to Vendor users."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'vendor'
        )


class IsAdminOrOfficer(BasePermission):
    """Allow Admin or Procurement Officer."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ('admin', 'officer')
        )


class IsAdminOrApprover(BasePermission):
    """Allow Admin or Manager/Approver."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ('admin', 'approver')
        )


class IsOfficerOrApprover(BasePermission):
    """Allow Officer or Approver."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ('officer', 'approver')
        )
