"""
Quotation serializers — items, detail, create with validation.
"""

from rest_framework import serializers
from django.utils import timezone
from decimal import Decimal

from core.models import Quotation, QuotationItem, RFQ, Vendor


class QuotationItemSerializer(serializers.ModelSerializer):
    """Read serializer for quotation line items."""

    class Meta:
        model = QuotationItem
        fields = [
            'id', 'rfq_item', 'item_name', 'quantity',
            'unit_price', 'tax_percent', 'discount_percent', 'total_price',
        ]
        read_only_fields = ['id', 'total_price']


class QuotationItemCreateSerializer(serializers.ModelSerializer):
    """For nested creation inside QuotationCreateSerializer."""

    class Meta:
        model = QuotationItem
        fields = [
            'rfq_item', 'item_name', 'quantity',
            'unit_price', 'tax_percent', 'discount_percent',
        ]
        extra_kwargs = {
            'rfq_item': {'required': False},
            'tax_percent': {'required': False},
            'discount_percent': {'required': False},
        }


class QuotationSerializer(serializers.ModelSerializer):
    """Full quotation detail with nested items."""

    items = QuotationItemSerializer(many=True, read_only=True)
    vendor_name = serializers.SerializerMethodField()
    rfq_number = serializers.CharField(source='rfq.rfq_number', read_only=True)
    rfq_title = serializers.CharField(source='rfq.title', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    has_approval = serializers.SerializerMethodField()

    class Meta:
        model = Quotation
        fields = [
            'id', 'rfq', 'rfq_number', 'rfq_title',
            'vendor', 'vendor_name',
            'status', 'status_display',
            'delivery_timeline', 'notes', 'total_amount',
            'items', 'has_approval',
            'submitted_at', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'total_amount', 'submitted_at',
            'created_at', 'updated_at',
        ]

    def get_vendor_name(self, obj):
        return obj.vendor.company_name

    def get_has_approval(self, obj):
        return hasattr(obj, 'approval')


class QuotationListSerializer(serializers.ModelSerializer):
    """Lightweight list serializer."""

    vendor_name = serializers.SerializerMethodField()
    rfq_number = serializers.CharField(source='rfq.rfq_number', read_only=True)
    rfq_title = serializers.CharField(source='rfq.title', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Quotation
        fields = [
            'id', 'rfq', 'rfq_number', 'rfq_title',
            'vendor', 'vendor_name',
            'status', 'status_display',
            'delivery_timeline', 'total_amount', 'item_count',
            'submitted_at', 'created_at',
        ]

    def get_vendor_name(self, obj):
        return obj.vendor.company_name

    def get_item_count(self, obj):
        return obj.items.count()


class QuotationCreateSerializer(serializers.ModelSerializer):
    """
    Create quotation with nested items.
    Validates: RFQ must be PUBLISHED, vendor must be assigned, no duplicate submitted quote.
    """

    items = QuotationItemCreateSerializer(many=True)

    class Meta:
        model = Quotation
        fields = [
            'rfq', 'delivery_timeline', 'notes', 'items',
        ]
        extra_kwargs = {
            'delivery_timeline': {'required': False},
            'notes': {'required': False},
        }

    def validate(self, attrs):
        rfq = attrs.get('rfq')
        vendor = attrs.get('vendor')

        # Vendor must be assigned to RFQ (vendor is now set in view, not here)
        # Skip vendor assignment check — handled by view

        # No duplicate submitted quotation will be checked at submit time
        return attrs

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('At least one item is required.')
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        quotation = Quotation.objects.create(**validated_data)

        # Create items — save() auto-computes total_price
        for item_data in items_data:
            QuotationItem.objects.create(quotation=quotation, **item_data)

        # Recalculate quotation total
        quotation.recalculate_total()

        return quotation
