"""
Analytics & Dashboard Report views.
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Sum
from django.utils import timezone
from django.db.models.functions import TruncMonth

from rest_framework.permissions import IsAuthenticated
from core.models import RFQ, Approval, Invoice, ActivityLog, Vendor, Quotation, PurchaseOrder
from core.serializers.logs import ActivityLogSerializer
from core.utils.permissions import IsAdminOrOfficer

class DashboardStatsView(APIView):
    """
    GET /api/v1/reports/dashboard/
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # Vendor gets their own stats
        if hasattr(user, 'role') and user.role == 'vendor':
            vendor_qs = Vendor.objects.filter(user=user)
            my_quotations = Quotation.objects.filter(vendor__in=vendor_qs).count()
            my_pos = PurchaseOrder.objects.filter(vendor__in=vendor_qs).count()
            my_invoices = Invoice.objects.filter(vendor__in=vendor_qs).count()
            return Response({
                'my_quotations': my_quotations,
                'my_pos': my_pos,
                'my_invoices': my_invoices,
            })

        # Officer / Admin stats
        now = timezone.now()
        active_rfqs = RFQ.objects.filter(status=RFQ.Status.PUBLISHED).count()
        pending_approvals = Approval.objects.filter(status=Approval.Status.PENDING).count()
        
        # Spend this month
        invoices_this_month = Invoice.objects.filter(
            status__in=[Invoice.Status.PENDING, Invoice.Status.SENT, Invoice.Status.PAID],
            invoice_date__year=now.year,
            invoice_date__month=now.month
        )
        spend_this_month = invoices_this_month.aggregate(total=Sum('total_amount'))['total'] or 0

        recent_activity = ActivityLog.objects.select_related('user').order_by('-timestamp')[:10]

        return Response({
            'active_rfqs': active_rfqs,
            'pending_approvals': pending_approvals,
            'spend_this_month': spend_this_month,
            'recent_activity': ActivityLogSerializer(recent_activity, many=True).data
        })

class SpendByCategoryView(APIView):
    """
    GET /api/v1/reports/spend-by-category/
    """
    permission_classes = [IsAdminOrOfficer]

    def get(self, request):
        spend_data = Invoice.objects.filter(
            status__in=[Invoice.Status.PENDING, Invoice.Status.SENT, Invoice.Status.PAID]
        ).values('purchase_order__rfq__category').annotate(
            total=Sum('total_amount')
        ).order_by('-total')
        
        result = [
            {
                'category': item['purchase_order__rfq__category'],
                'category_display': dict(Vendor.Category.choices).get(
                    item['purchase_order__rfq__category'],
                    item['purchase_order__rfq__category'] or 'Unknown'
                ),
                'total': item['total']
            }
            for item in spend_data if item['purchase_order__rfq__category']
        ]
        return Response(result)

class TopVendorsView(APIView):
    """
    GET /api/v1/reports/top-vendors/
    """
    permission_classes = [IsAdminOrOfficer]

    def get(self, request):
        vendors = Vendor.objects.annotate(
            total_spend=Sum('invoices__total_amount', filter=models.Q(invoices__status__in=[Invoice.Status.PENDING, Invoice.Status.SENT, Invoice.Status.PAID]))
        ).filter(total_spend__gt=0).order_by('-total_spend')[:5]

        return Response([
            {'vendor_id': v.id, 'company_name': v.company_name, 'total_spend': v.total_spend}
            for v in vendors
        ])

from django.db import models # Added due to Q object above

class MonthlyTrendView(APIView):
    """
    GET /api/v1/reports/monthly-trend/?year=YYYY
    """
    permission_classes = [IsAdminOrOfficer]

    def get(self, request):
        year = request.query_params.get('year', timezone.now().year)
        try:
            year = int(year)
        except ValueError:
            year = timezone.now().year

        trends = Invoice.objects.filter(
            status__in=[Invoice.Status.PENDING, Invoice.Status.SENT, Invoice.Status.PAID],
            invoice_date__year=year
        ).annotate(
            month=TruncMonth('invoice_date')
        ).values('month').annotate(
            total=Sum('total_amount')
        ).order_by('month')

        result = [
            {'month': item['month'].strftime('%b %Y'), 'total': item['total']}
            for item in trends
        ]
        return Response(result)
