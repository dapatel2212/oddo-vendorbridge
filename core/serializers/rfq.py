"""
RFQ serializers — items, detail (nested read), create (bulk items + vendor assignment).
"""

from rest_framework import serializers
from core.models import RFQ, RFQItem, Vendor


class RFQItemSerializer(serializers.ModelSerializer):
    """RFQ line item serializer."""

    unit_display = serializers.CharField(source='get_unit_display', read_only=True)

    class Meta:
        model = RFQItem
        fields = ['id', 'item_name', 'description', 'quantity', 'unit', 'unit_display']
        read_only_fields = ['id']


class RFQItemCreateSerializer(serializers.ModelSerializer):
    """For nested creation inside RFQCreateSerializer."""

    class Meta:
        model = RFQItem
        fields = ['item_name', 'description', 'quantity', 'unit']


class RFQSerializer(serializers.ModelSerializer):
    """Full RFQ detail with nested items and vendor info."""

    items = RFQItemSerializer(many=True, read_only=True)
    vendors = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    quotation_count = serializers.SerializerMethodField()

    class Meta:
        model = RFQ
        fields = [
            'id', 'rfq_number', 'title', 'description', 'category',
            'status', 'status_display', 'deadline',
            'items', 'vendors', 'quotation_count',
            'attachment', 'created_by', 'created_by_name',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'rfq_number', 'created_by', 'created_at', 'updated_at']

    def get_vendors(self, obj):
        return [
            {
                'id': v.id,
                'company_name': v.company_name,
                'contact_email': v.contact_email,
                'status': v.status,
            }
            for v in obj.vendors.all()
        ]

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name()
        return None

    def get_quotation_count(self, obj):
        return obj.quotations.count()


class RFQListSerializer(serializers.ModelSerializer):
    """Lightweight list serializer."""

    status_display = serializers.CharField(source='get_status_display', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()
    vendor_count = serializers.SerializerMethodField()
    quotation_count = serializers.SerializerMethodField()

    class Meta:
        model = RFQ
        fields = [
            'id', 'rfq_number', 'title', 'category',
            'status', 'status_display', 'deadline',
            'item_count', 'vendor_count', 'quotation_count',
            'created_by_name', 'created_at',
        ]

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name()
        return None

    def get_item_count(self, obj):
        return obj.items.count()

    def get_vendor_count(self, obj):
        return obj.vendors.count()

    def get_quotation_count(self, obj):
        return obj.quotations.count()


class RFQCreateSerializer(serializers.ModelSerializer):
    """Create RFQ with nested items + vendor IDs."""

    items = RFQItemCreateSerializer(many=True)
    vendor_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
        default=[],
    )

    class Meta:
        model = RFQ
        fields = [
            'title', 'description', 'category', 'deadline',
            'attachment', 'items', 'vendor_ids',
        ]

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('At least one item is required.')
        return value

    def validate_vendor_ids(self, value):
        if value:
            existing = set(Vendor.objects.filter(
                id__in=value, status=Vendor.Status.ACTIVE
            ).values_list('id', flat=True))
            invalid = set(value) - existing
            if invalid:
                raise serializers.ValidationError(
                    f'Invalid or inactive vendor IDs: {list(invalid)}'
                )
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        vendor_ids = validated_data.pop('vendor_ids', [])

        rfq = RFQ.objects.create(**validated_data)

        # Bulk create items
        RFQItem.objects.bulk_create([
            RFQItem(rfq=rfq, **item) for item in items_data
        ])

        # Assign vendors
        if vendor_ids:
            vendors = Vendor.objects.filter(id__in=vendor_ids)
            rfq.vendors.set(vendors)

        return rfq


class RFQUpdateSerializer(serializers.ModelSerializer):
    """Update RFQ basic fields (not items/vendors — use separate endpoints)."""

    class Meta:
        model = RFQ
        fields = ['title', 'description', 'category', 'deadline', 'attachment']
