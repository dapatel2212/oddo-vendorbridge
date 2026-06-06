"""
Quotation views — CRUD, submit (triggers approval creation).
"""

from rest_framework import generics, status, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone

from core.models import Quotation, Approval, ActivityLog
from core.serializers.quotation import (
    QuotationSerializer,
    QuotationListSerializer,
    QuotationCreateSerializer,
)
from core.utils.permissions import IsVendor, IsAdminOrOfficer


class QuotationPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


class QuotationListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/quotations/ — list quotations
      Vendors: see own only
      Officers/Admin: see all (optionally filter by ?rfq=<id>)
    POST /api/v1/quotations/ — create quotation (any authenticated user)
    """

    pagination_class = QuotationPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['rfq', 'vendor', 'status']
    search_fields = ['rfq__rfq_number', 'rfq__title', 'vendor__company_name']
    ordering_fields = ['created_at', 'total_amount']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return QuotationCreateSerializer
        return QuotationListSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Quotation.objects.select_related('rfq', 'vendor')
        if user.role == 'vendor':
            # Vendor sees only own quotations
            return qs.filter(vendor__user=user)
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        try:
            from core.models import Vendor, QuotationItem
            vendor = Vendor.objects.get(user=user)
        except Vendor.DoesNotExist:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('No vendor profile found for this user.')

        rfq = serializer.validated_data['rfq']
        # Pop items so serializer.create() doesn't try to handle them
        items_data = serializer.validated_data.pop('items', [])
        delivery_timeline = serializer.validated_data.get('delivery_timeline', '')
        notes = serializer.validated_data.get('notes', '')

        existing = Quotation.objects.filter(rfq=rfq, vendor=vendor).first()
        if existing:
            if existing.status == Quotation.Status.SUBMITTED:
                from rest_framework.exceptions import ValidationError
                raise ValidationError('A submitted quotation already exists for this RFQ.')
            existing.delivery_timeline = delivery_timeline
            existing.notes = notes
            existing.save(update_fields=['delivery_timeline', 'notes'])
            existing.items.all().delete()
            quotation = existing
        else:
            # Create without items (we handle them below)
            quotation = Quotation.objects.create(
                rfq=rfq, vendor=vendor,
                delivery_timeline=delivery_timeline,
                notes=notes,
            )

        # Create all items
        for item_data in items_data:
            QuotationItem.objects.create(quotation=quotation, **item_data)

        quotation.recalculate_total()
        serializer.instance = quotation

        ActivityLog.objects.create(
            user=user,
            entity_type=ActivityLog.EntityType.QUOTATION,
            entity_id=quotation.id,
            action=ActivityLog.Action.UPDATED if existing else ActivityLog.Action.CREATED,
            description=f'Quotation {"updated" if existing else "created"} by {vendor.company_name} for {rfq.rfq_number}',
        )



    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            self.perform_create(serializer)
        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({'error': str(e)}, status=500)
        
        quotation = Quotation.objects.select_related('rfq', 'vendor').prefetch_related(
            'items'
        ).get(pk=serializer.instance.pk)
        
        # If client requests submit, flip status and create approval
        submit_status = request.data.get('status', '')
        if submit_status == 'submitted' and quotation.status == Quotation.Status.DRAFT:
            quotation.status = Quotation.Status.SUBMITTED
            quotation.submitted_at = timezone.now()
            quotation.save(update_fields=['status', 'submitted_at'])
            Approval.objects.create(
                quotation=quotation,
                status=Approval.Status.PENDING,
                initiated_by=request.user,
            )
        
        return Response(
            QuotationSerializer(quotation).data,
            status=status.HTTP_201_CREATED,
        )



class QuotationDetailView(generics.RetrieveUpdateAPIView):
    """
    GET   /api/v1/quotations/<id>/
    PATCH /api/v1/quotations/<id>/ — update draft quotation only
    """

    queryset = Quotation.objects.select_related('rfq', 'vendor').prefetch_related('items')
    serializer_class = QuotationSerializer
    lookup_field = 'pk'

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'vendor':
            return qs.filter(vendor__user=user)
        return qs


class QuotationSubmitView(APIView):
    """
    POST /api/v1/quotations/<id>/submit/
    Sets status=SUBMITTED, creates Approval(status=PENDING).
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            quotation = Quotation.objects.select_related('rfq', 'vendor').get(pk=pk)
        except Quotation.DoesNotExist:
            return Response(
                {'error': 'Quotation not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Only draft quotations can be submitted
        if quotation.status != Quotation.Status.DRAFT:
            return Response(
                {'error': f'Cannot submit quotation in "{quotation.get_status_display()}" status.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Must have items
        if not quotation.items.exists():
            return Response(
                {'error': 'Quotation must have at least one item.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Submit
        quotation.status = Quotation.Status.SUBMITTED
        quotation.submitted_at = timezone.now()
        quotation.save(update_fields=['status', 'submitted_at'])

        # Create approval record
        Approval.objects.create(
            quotation=quotation,
            status=Approval.Status.PENDING,
            initiated_by=request.user,
        )

        # Log
        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.QUOTATION,
            entity_id=quotation.id,
            action=ActivityLog.Action.SUBMITTED,
            description=(
                f'Quotation submitted by {quotation.vendor.company_name} '
                f'for {quotation.rfq.rfq_number} — ₹{quotation.total_amount}'
            ),
        )

        return Response({
            'message': 'Quotation submitted and sent for approval.',
            'quotation': QuotationSerializer(quotation).data,
        })


class QuotationsByRFQView(generics.ListAPIView):
    """
    GET /api/v1/quotations/by-rfq/<rfq_id>/
    All quotations for a specific RFQ (for comparison screen).
    """

    serializer_class = QuotationSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        rfq_id = self.kwargs['rfq_id']
        return Quotation.objects.filter(
            rfq_id=rfq_id
        ).select_related('rfq', 'vendor').prefetch_related('items')


class QuotationComparisonView(APIView):
    """
    GET /api/v1/rfqs/<rfq_id>/compare/

    Structured comparison response:
    {
      rfq: {id, rfq_number, title},
      items: [
        {rfq_item_id, item_name, quantity,
         vendors: [{vendor_id, name, unit_price, total_price, is_lowest_unit_price}]}
      ],
      summary: [
        {quotation_id, vendor_id, company_name, total_amount,
         delivery_timeline, is_best_value}
      ]
    }
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        from core.models import RFQ, RFQItem
        rfq_id = pk

        # Fetch RFQ
        try:
            rfq = RFQ.objects.prefetch_related('items').get(pk=rfq_id)
        except RFQ.DoesNotExist:
            return Response({'error': 'RFQ not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Only submitted quotations participate in comparison
        quotations = (
            Quotation.objects
            .filter(rfq=rfq, status=Quotation.Status.SUBMITTED)
            .select_related('vendor')
            .prefetch_related('items__rfq_item')
        )

        if not quotations.exists():
            return Response({
                'rfq': {'id': rfq.id, 'rfq_number': rfq.rfq_number, 'title': rfq.title},
                'items': [],
                'summary': [],
                'message': 'No submitted quotations found for this RFQ.',
            })

        # ── Build item-level comparison ────────────────────────────────────
        rfq_items = list(rfq.items.all())
        items_comparison = []

        for rfq_item in rfq_items:
            vendor_rows = []
            for q in quotations:
                # Match quote item to rfq_item (by rfq_item FK or item_name fallback)
                qi = q.items.filter(rfq_item=rfq_item).first()
                if qi is None:
                    qi = q.items.filter(item_name__iexact=rfq_item.item_name).first()
                if qi:
                    vendor_rows.append({
                        'vendor_id': q.vendor.id,
                        'company_name': q.vendor.company_name,
                        'unit_price': str(qi.unit_price),
                        'total_price': str(qi.total_price),
                        'tax_percent': str(qi.tax_percent),
                        'discount_percent': str(qi.discount_percent),
                        '_unit_price_val': qi.unit_price,  # for comparison
                    })

            # Mark lowest unit_price per item
            if vendor_rows:
                min_unit = min(r['_unit_price_val'] for r in vendor_rows)
                for r in vendor_rows:
                    r['is_lowest_unit_price'] = (r['_unit_price_val'] == min_unit)
                    del r['_unit_price_val']

            items_comparison.append({
                'rfq_item_id': rfq_item.id,
                'item_name': rfq_item.item_name,
                'quantity': rfq_item.quantity,
                'unit': rfq_item.unit,
                'vendors': vendor_rows,
            })

        # ── Build summary (one row per quotation) ─────────────────────────
        summary = []
        for q in quotations:
            summary.append({
                'quotation_id': q.id,
                'vendor_id': q.vendor.id,
                'company_name': q.vendor.company_name,
                'total_amount': str(q.total_amount),
                'delivery_timeline': q.delivery_timeline,
                'notes': q.notes,
                'submitted_at': str(q.submitted_at) if q.submitted_at else None,
                '_total_val': q.total_amount,  # for comparison
            })

        # Mark best value (lowest total_amount)
        if summary:
            min_total = min(s['_total_val'] for s in summary)
            for s in summary:
                s['is_best_value'] = (s['_total_val'] == min_total)
                del s['_total_val']

        return Response({
            'rfq': {
                'id': rfq.id,
                'rfq_number': rfq.rfq_number,
                'title': rfq.title,
                'deadline': str(rfq.deadline),
                'category': rfq.category,
            },
            'items': items_comparison,
            'summary': summary,
        })

