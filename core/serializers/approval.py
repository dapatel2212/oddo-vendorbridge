"""
Approval serializers.
"""

from rest_framework import serializers
from core.models import Approval
from core.serializers.quotation import QuotationSerializer


class ApprovalSerializer(serializers.ModelSerializer):
    """Full approval context."""

    quotation = QuotationSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    initiated_by_name = serializers.SerializerMethodField()
    approved_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Approval
        fields = [
            'id', 'quotation', 'status', 'status_display',
            'remarks', 'initiated_by', 'initiated_by_name',
            'approved_by', 'approved_by_name',
            'decided_at', 'created_at', 'updated_at'
        ]

    def get_initiated_by_name(self, obj):
        return obj.initiated_by.get_full_name() if obj.initiated_by else None

    def get_approved_by_name(self, obj):
        return obj.approved_by.get_full_name() if obj.approved_by else None


class ApprovalActionSerializer(serializers.Serializer):
    """Action serializer for approve/reject."""

    action = serializers.ChoiceField(choices=['approve', 'reject'])
    remarks = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs.get('action') == 'reject' and not attrs.get('remarks'):
            raise serializers.ValidationError({"remarks": "Remarks are required when rejecting."})
        return attrs
