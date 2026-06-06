"""
Purchase order views — List, Detail, Status change (to send/complete).
"""

from rest_framework import generics, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone

from core.models import PurchaseOrder, ActivityLog
from core.serializers.purchase_order import PurchaseOrderSerializer
from core.utils.permissions import IsAdminOrOfficer, IsVendor

class PurchaseOrderListView(generics.ListAPIView):
    """
    GET /api/v1/purchase-orders/
    """
    serializer_class = PurchaseOrderSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'vendor']
    search_fields = ['po_number', 'vendor__company_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        qs = PurchaseOrder.objects.select_related('approval', 'vendor', 'rfq')
        if user.role == 'vendor':
            return qs.filter(vendor__user=user)
        return qs

class PurchaseOrderDetailView(generics.RetrieveUpdateAPIView):
    """
    GET /api/v1/purchase-orders/<id>/
    PATCH /api/v1/purchase-orders/<id>/ (update delivery date/notes before issuing)
    """
    serializer_class = PurchaseOrderSerializer
    lookup_field = 'pk'

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
            return [IsAdminOrOfficer()]
        # Vendors can view their own, handled by queryset
        return []

    def get_queryset(self):
        user = self.request.user
        qs = PurchaseOrder.objects.select_related('approval', 'vendor', 'rfq')
        if user.role == 'vendor':
            return qs.filter(vendor__user=user)
        return qs

class PurchaseOrderIssueView(APIView):
    """
    POST /api/v1/purchase-orders/<id>/issue/
    Moves PO to ISSUED status and emails vendor.
    """
    permission_classes = [IsAdminOrOfficer]

    def post(self, request, pk):
        try:
            po = PurchaseOrder.objects.select_related('vendor').get(pk=pk)
        except PurchaseOrder.DoesNotExist:
            return Response({'error': 'PO not found.'}, status=status.HTTP_404_NOT_FOUND)

        if po.status != PurchaseOrder.Status.DRAFT:
            return Response({'error': f'PO must be in Draft state. Current state: {po.get_status_display()}'}, status=status.HTTP_400_BAD_REQUEST)

        po.status = PurchaseOrder.Status.ISSUED
        po.save(update_fields=['status'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.PURCHASE_ORDER,
            entity_id=po.id,
            action=ActivityLog.Action.ISSUED,
            description=f"PO {po.po_number} issued to {po.vendor.company_name}",
        )

        # In real app: email logic here

        return Response({
            'message': f'Purchase Order {po.po_number} issued successfully.',
            'po': PurchaseOrderSerializer(po).data
        })
