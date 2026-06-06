"""
Vendor views — CRUD, status management, dropdown list.
Logs ActivityLog on create/update/status-change.
"""

from rest_framework import generics, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend

from core.models import Vendor, ActivityLog
from core.serializers.vendor import (
    VendorSerializer,
    VendorListSerializer,
    VendorDropdownSerializer,
    VendorCreateUpdateSerializer,
    VendorStatusSerializer,
)
from core.utils.permissions import IsAdmin, IsAdminOrOfficer


class VendorPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


class VendorListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/vendors/ — list vendors (filter by status, category, search)
    POST /api/v1/vendors/ — create vendor (Officer/Admin only)
    """

    queryset = Vendor.objects.all()
    pagination_class = VendorPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'category']
    search_fields = ['company_name', 'gst_number', 'contact_person', 'contact_email']
    ordering_fields = ['company_name', 'created_at', 'rating']
    ordering = ['-created_at']

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminOrOfficer()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return VendorCreateUpdateSerializer
        return VendorListSerializer

    def perform_create(self, serializer):
        vendor = serializer.save(created_by=self.request.user)

        # Log activity
        ActivityLog.objects.create(
            user=self.request.user,
            entity_type=ActivityLog.EntityType.VENDOR,
            entity_id=vendor.id,
            action=ActivityLog.Action.CREATED,
            description=f'Vendor created: {vendor.company_name}',
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        # Return full vendor detail
        vendor = Vendor.objects.get(pk=serializer.instance.pk)
        return Response(
            VendorSerializer(vendor).data,
            status=status.HTTP_201_CREATED,
        )


class VendorDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/v1/vendors/<id>/ — vendor detail
    PUT    /api/v1/vendors/<id>/ — full update
    PATCH  /api/v1/vendors/<id>/ — partial update
    DELETE /api/v1/vendors/<id>/ — soft delete (status=BLOCKED)
    """

    queryset = Vendor.objects.all()
    lookup_field = 'pk'

    def get_permissions(self):
        if self.request.method in ('PUT', 'PATCH', 'DELETE'):
            return [IsAdminOrOfficer()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return VendorCreateUpdateSerializer
        return VendorSerializer

    def perform_update(self, serializer):
        vendor = serializer.save()

        ActivityLog.objects.create(
            user=self.request.user,
            entity_type=ActivityLog.EntityType.VENDOR,
            entity_id=vendor.id,
            action=ActivityLog.Action.UPDATED,
            description=f'Vendor updated: {vendor.company_name}',
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(VendorSerializer(instance).data)

    def destroy(self, request, *args, **kwargs):
        """Soft delete — set status to BLOCKED instead of deleting."""
        vendor = self.get_object()
        vendor.status = Vendor.Status.BLOCKED
        vendor.save(update_fields=['status'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.VENDOR,
            entity_id=vendor.id,
            action=ActivityLog.Action.DELETED,
            description=f'Vendor blocked (soft-deleted): {vendor.company_name}',
        )

        return Response(
            {'message': f'Vendor "{vendor.company_name}" has been blocked.'},
            status=status.HTTP_200_OK,
        )


class VendorStatusView(APIView):
    """
    PATCH /api/v1/vendors/<id>/status/ — update vendor status (Admin only)
    """

    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        try:
            vendor = Vendor.objects.get(pk=pk)
        except Vendor.DoesNotExist:
            return Response(
                {'error': 'Vendor not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = VendorStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        old_status = vendor.get_status_display()
        vendor.status = serializer.validated_data['status']
        vendor.save(update_fields=['status'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.VENDOR,
            entity_id=vendor.id,
            action=ActivityLog.Action.UPDATED,
            description=f'Vendor status changed: {old_status} → {vendor.get_status_display()}',
        )

        return Response(VendorSerializer(vendor).data)


class VendorDropdownView(generics.ListAPIView):
    """
    GET /api/v1/vendors/dropdown/ — all ACTIVE vendors, no pagination.
    Used by RFQ wizard vendor assignment.
    """

    serializer_class = VendorDropdownSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Vendor.objects.filter(
            status=Vendor.Status.ACTIVE
        ).order_by('company_name')
