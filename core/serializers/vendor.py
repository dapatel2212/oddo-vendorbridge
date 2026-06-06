"""
Vendor serializers — full detail, list (lightweight), create/update.
"""

from rest_framework import serializers
from core.models import Vendor, User


class VendorSerializer(serializers.ModelSerializer):
    """Full vendor detail serializer."""

    created_by_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = Vendor
        fields = [
            'id', 'company_name', 'gst_number', 'category', 'category_display',
            'contact_person', 'contact_email', 'contact_phone',
            'address', 'city', 'state', 'country',
            'status', 'status_display', 'rating',
            'user', 'created_by', 'created_by_name',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_by', 'created_at', 'updated_at', 'rating']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name()
        return None


class VendorListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for lists and dropdowns."""

    status_display = serializers.CharField(source='get_status_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = Vendor
        fields = [
            'id', 'company_name', 'gst_number', 'category', 'category_display',
            'contact_email', 'contact_phone', 'status', 'status_display', 'rating',
        ]


class VendorDropdownSerializer(serializers.ModelSerializer):
    """Minimal serializer for dropdown selectors (RFQ wizard)."""

    class Meta:
        model = Vendor
        fields = ['id', 'company_name', 'category', 'gst_number']


class VendorCreateUpdateSerializer(serializers.ModelSerializer):
    """Create/update vendor with validation."""

    class Meta:
        model = Vendor
        fields = [
            'company_name', 'gst_number', 'category',
            'contact_person', 'contact_email', 'contact_phone',
            'address', 'city', 'state', 'country',
            'status', 'user',
        ]
        extra_kwargs = {
            'user': {'required': False},
            'status': {'required': False},
        }

    def validate_gst_number(self, value):
        """Validate GST format: 15 chars alphanumeric."""
        value = value.upper().strip()
        if len(value) != 15:
            raise serializers.ValidationError('GST number must be exactly 15 characters.')
        if not value.isalnum():
            raise serializers.ValidationError('GST number must be alphanumeric.')
        return value

    def validate_company_name(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError('Company name too short.')
        return value.strip()


class VendorStatusSerializer(serializers.Serializer):
    """For status-only updates."""

    status = serializers.ChoiceField(choices=Vendor.Status.choices)
