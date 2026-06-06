"""
RFQ views — CRUD, send (publish + email vendors), close.
"""

from rest_framework import generics, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from django.core.mail import send_mass_mail
from django.conf import settings
from django.utils import timezone

from core.models import RFQ, ActivityLog
from core.serializers.rfq import (
    RFQSerializer,
    RFQListSerializer,
    RFQCreateSerializer,
    RFQUpdateSerializer,
)
from core.utils.permissions import IsAdminOrOfficer


class RFQPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


class RFQListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/rfqs/ — list RFQs
      Officers/Admin: see all
      Vendors: see only assigned ones
    POST /api/v1/rfqs/ — create RFQ (Officer/Admin)
    """

    pagination_class = RFQPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'category']
    search_fields = ['rfq_number', 'title', 'description']
    ordering_fields = ['created_at', 'deadline', 'title']
    ordering = ['-created_at']

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminOrOfficer()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return RFQCreateSerializer
        return RFQListSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'vendor':
            # Vendor sees only RFQs they're assigned to
            return RFQ.objects.filter(
                vendors__user=user
            ).distinct()
        return RFQ.objects.all()

    def perform_create(self, serializer):
        rfq = serializer.save(created_by=self.request.user)

        ActivityLog.objects.create(
            user=self.request.user,
            entity_type=ActivityLog.EntityType.RFQ,
            entity_id=rfq.id,
            action=ActivityLog.Action.CREATED,
            description=f'RFQ created: {rfq.rfq_number} — {rfq.title}',
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        rfq = RFQ.objects.prefetch_related('items', 'vendors').get(pk=serializer.instance.pk)
        return Response(
            RFQSerializer(rfq).data,
            status=status.HTTP_201_CREATED,
        )


class RFQDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/v1/rfqs/<id>/
    PUT    /api/v1/rfqs/<id>/
    PATCH  /api/v1/rfqs/<id>/
    DELETE /api/v1/rfqs/<id>/ — sets status=CANCELLED
    """

    queryset = RFQ.objects.prefetch_related('items', 'vendors')
    lookup_field = 'pk'

    def get_permissions(self):
        if self.request.method in ('PUT', 'PATCH', 'DELETE'):
            return [IsAdminOrOfficer()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return RFQUpdateSerializer
        return RFQSerializer

    def perform_update(self, serializer):
        rfq = serializer.save()
        ActivityLog.objects.create(
            user=self.request.user,
            entity_type=ActivityLog.EntityType.RFQ,
            entity_id=rfq.id,
            action=ActivityLog.Action.UPDATED,
            description=f'RFQ updated: {rfq.rfq_number}',
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        instance.refresh_from_db()
        return Response(RFQSerializer(instance).data)

    def destroy(self, request, *args, **kwargs):
        rfq = self.get_object()
        rfq.status = RFQ.Status.CANCELLED
        rfq.save(update_fields=['status'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.RFQ,
            entity_id=rfq.id,
            action=ActivityLog.Action.CANCELLED,
            description=f'RFQ cancelled: {rfq.rfq_number}',
        )

        return Response(
            {'message': f'RFQ {rfq.rfq_number} cancelled.'},
            status=status.HTTP_200_OK,
        )


class RFQSendView(APIView):
    """
    POST /api/v1/rfqs/<id>/send/
    Publishes RFQ (status → PUBLISHED) and emails assigned vendors.
    """

    permission_classes = [IsAdminOrOfficer]

    def post(self, request, pk):
        try:
            rfq = RFQ.objects.prefetch_related('vendors').get(pk=pk)
        except RFQ.DoesNotExist:
            return Response(
                {'error': 'RFQ not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if rfq.status != RFQ.Status.DRAFT:
            return Response(
                {'error': f'Cannot send RFQ in "{rfq.get_status_display()}" status. Must be Draft.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not rfq.vendors.exists():
            return Response(
                {'error': 'No vendors assigned to this RFQ.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Update status
        rfq.status = RFQ.Status.PUBLISHED
        rfq.save(update_fields=['status'])

        # Build email messages for each vendor
        deadline_str = rfq.deadline.strftime('%d %b %Y, %I:%M %p')
        messages = []
        for vendor in rfq.vendors.all():
            subject = f'RFQ Invitation: {rfq.rfq_number} — {rfq.title}'
            body = (
                f'Dear {vendor.contact_person or vendor.company_name},\n\n'
                f'You have been invited to quote for RFQ {rfq.rfq_number}.\n\n'
                f'Title: {rfq.title}\n'
                f'Category: {rfq.category}\n'
                f'Deadline: {deadline_str}\n\n'
                f'Please log in to VendorBridge to submit your quotation.\n\n'
                f'Regards,\n'
                f'VendorBridge Procurement Team'
            )
            messages.append((
                subject,
                body,
                settings.DEFAULT_FROM_EMAIL,
                [vendor.contact_email],
            ))

        # Send all emails
        if messages:
            try:
                send_mass_mail(messages, fail_silently=True)
            except Exception:
                pass  # Email failure shouldn't block RFQ publish

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.RFQ,
            entity_id=rfq.id,
            action=ActivityLog.Action.PUBLISHED,
            description=f'RFQ published and sent to {rfq.vendors.count()} vendor(s): {rfq.rfq_number}',
        )

        return Response({
            'message': f'RFQ {rfq.rfq_number} published and sent to {rfq.vendors.count()} vendor(s).',
            'rfq': RFQSerializer(rfq).data,
        })


class RFQCloseView(APIView):
    """
    POST /api/v1/rfqs/<id>/close/
    Closes RFQ (status → CLOSED). No more quotations accepted.
    """

    permission_classes = [IsAdminOrOfficer]

    def post(self, request, pk):
        try:
            rfq = RFQ.objects.get(pk=pk)
        except RFQ.DoesNotExist:
            return Response(
                {'error': 'RFQ not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if rfq.status not in (RFQ.Status.PUBLISHED, RFQ.Status.DRAFT):
            return Response(
                {'error': f'Cannot close RFQ in "{rfq.get_status_display()}" status.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        rfq.status = RFQ.Status.CLOSED
        rfq.save(update_fields=['status'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.RFQ,
            entity_id=rfq.id,
            action=ActivityLog.Action.CANCELLED,
            description=f'RFQ closed: {rfq.rfq_number}',
        )

        return Response({
            'message': f'RFQ {rfq.rfq_number} closed.',
            'rfq': RFQSerializer(rfq).data,
        })
