"""
Approval views — List, Detail, Action (Approve/Reject -> PO creation).
"""

from rest_framework import generics, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db import transaction

from core.models import Approval, Quotation, ActivityLog, PurchaseOrder
from core.serializers.approval import ApprovalSerializer, ApprovalActionSerializer
from core.serializers.purchase_order import PurchaseOrderSerializer
from core.utils.permissions import IsAdminOrApprover, IsAdminOrOfficer, IsOfficerOrApprover
from core.utils.po_utils import create_purchase_order

class ApprovalListView(generics.ListAPIView):
    """
    GET /api/v1/approvals/ — Officers/Approvers/Admin can view.
    """
    queryset = Approval.objects.select_related('quotation', 'quotation__vendor', 'quotation__rfq')
    serializer_class = ApprovalSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'vendor':
            return Approval.objects.none()  # vendors cannot see approvals
        return Approval.objects.select_related(
            'quotation', 'quotation__vendor', 'quotation__rfq'
        ).all()


class ApprovalDetailView(generics.RetrieveAPIView):
    """
    GET /api/v1/approvals/<id>/
    """
    queryset = Approval.objects.select_related('quotation', 'quotation__vendor', 'quotation__rfq')
    serializer_class = ApprovalSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'vendor':
            return Approval.objects.none()
        return Approval.objects.select_related(
            'quotation', 'quotation__vendor', 'quotation__rfq'
        ).all()


class ApprovalActionView(APIView):
    """
    PATCH /api/v1/approvals/<id>/action/
    { "action": "approve"|"reject", "remarks": "..." }
    """
    permission_classes = [IsAdminOrApprover]

    @transaction.atomic
    def patch(self, request, pk):
        try:
            approval = Approval.objects.select_related('quotation').get(pk=pk)
        except Approval.DoesNotExist:
            return Response({'error': 'Approval not found.'}, status=status.HTTP_404_NOT_FOUND)

        if approval.status != Approval.Status.PENDING:
            return Response(
                {'error': f'Cannot take action on approval in "{approval.get_status_display()}" status.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = ApprovalActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data['action']
        remarks = serializer.validated_data.get('remarks', '')

        approval.remarks = remarks
        approval.approved_by = request.user
        approval.decided_at = timezone.now()

        quotation = approval.quotation

        if action == 'approve':
            approval.status = Approval.Status.APPROVED
            quotation.status = Quotation.Status.SELECTED
            
            # create po
            po = create_purchase_order(approval, request.user)
            
            action_enum = ActivityLog.Action.APPROVED
            desc = f'Quotation {quotation.id} approved. PO {po.po_number} generated.'

        else:
            approval.status = Approval.Status.REJECTED
            quotation.status = Quotation.Status.REJECTED
            po = None
            action_enum = ActivityLog.Action.REJECTED
            desc = f'Quotation {quotation.id} rejected. Remarks: {remarks}'

        approval.save(update_fields=['status', 'remarks', 'approved_by', 'decided_at'])
        quotation.save(update_fields=['status'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.APPROVAL,
            entity_id=approval.id,
            action=action_enum,
            description=desc,
        )

        response_data = {'approval': ApprovalSerializer(approval).data}
        
        # Temporary fallback for PO serialization until next prompt
        if po:
             response_data['purchase_order'] = {
                 'id': po.id,
                 'po_number': po.po_number,
                 'status': po.status,
                 'total_amount': po.total_amount
             }

        return Response(response_data, status=status.HTTP_200_OK)
