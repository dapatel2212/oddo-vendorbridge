"""
Purchase Order serializers.
"""
from rest_framework import serializers
from core.models import PurchaseOrder, Invoice, QuotationItem


class InvoiceInlineSerializer(serializers.ModelSerializer):
    """Minimal invoice data embedded inside PO."""
    class Meta:
        model = Invoice
        fields = ['id', 'invoice_number', 'status', 'total_amount', 'due_date']


class POItemSerializer(serializers.ModelSerializer):
    """Quotation items used as PO line items."""
    item_name = serializers.CharField(source='item_name', read_only=True)

    class Meta:
        model = QuotationItem
        fields = ['id', 'item_name', 'quantity', 'unit_price', 'total_price', 'tax_percent']


class PurchaseOrderSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    vendor_name = serializers.CharField(source='vendor.company_name', read_only=True)
    rfq_title = serializers.CharField(source='rfq.title', read_only=True)
    invoice = serializers.SerializerMethodField()
    items = serializers.SerializerMethodField()

    class Meta:
        model = PurchaseOrder
        fields = [
            'id', 'po_number', 'approval', 'vendor', 'vendor_name', 'rfq', 'rfq_title',
            'total_amount', 'status', 'status_display', 'po_date',
            'delivery_date', 'notes', 'created_by', 'created_at', 'updated_at',
            'invoice', 'items',
        ]
        read_only_fields = ['id', 'po_number', 'total_amount', 'created_by', 'created_at', 'updated_at']

    def get_invoice(self, obj):
        try:
            return InvoiceInlineSerializer(obj.invoice).data
        except Exception:
            return None

    def get_items(self, obj):
        """Fetch line items from the linked quotation."""
        try:
            items = obj.approval.quotation.items.all()
            return POItemSerializer(items, many=True).data
        except Exception:
            return []
