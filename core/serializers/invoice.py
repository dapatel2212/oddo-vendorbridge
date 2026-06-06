"""
Invoice serializers.
"""
from rest_framework import serializers
from core.models import Invoice

class InvoiceSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    vendor_name = serializers.CharField(source='vendor.company_name', read_only=True)
    po_number = serializers.CharField(source='purchase_order.po_number', read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'purchase_order', 'po_number', 'vendor', 'vendor_name',
            'subtotal', 'gst_percent', 'gst_amount', 'total_amount',
            'status', 'status_display', 'invoice_date', 'due_date', 'notes',
            'email_sent_at', 'created_by', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'invoice_number', 'gst_amount', 'total_amount', 'email_sent_at', 'created_by', 'created_at', 'updated_at']
