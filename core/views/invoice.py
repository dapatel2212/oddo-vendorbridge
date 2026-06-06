"""
Invoice views — List, Detail, Generation, Status update, PDF (stub), Email (stub).
"""

from rest_framework import generics, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.http import HttpResponse
from datetime import timedelta

from core.models import Invoice, PurchaseOrder, ActivityLog
from core.serializers.invoice import InvoiceSerializer
from core.utils.permissions import IsAdminOrOfficer, IsVendor
from core.utils.pdf_utils import generate_invoice_pdf
from core.utils.email_utils import send_invoice_email

class InvoiceListView(generics.ListAPIView):
    """
    GET /api/v1/invoices/
    """
    serializer_class = InvoiceSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'vendor']
    search_fields = ['invoice_number', 'vendor__company_name']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        qs = Invoice.objects.select_related('purchase_order', 'vendor')
        if user.role == 'vendor':
            return qs.filter(vendor__user=user)
        return qs

class InvoiceDetailView(generics.RetrieveAPIView):
    """
    GET /api/v1/invoices/<id>/
    """
    serializer_class = InvoiceSerializer
    lookup_field = 'pk'

    def get_queryset(self):
        user = self.request.user
        qs = Invoice.objects.select_related('purchase_order', 'vendor')
        if user.role == 'vendor':
            return qs.filter(vendor__user=user)
        return qs

class GenerateInvoiceView(APIView):
    """
    POST /api/v1/purchase-orders/<id>/generate-invoice/
    Creates Invoice from PO.
    """
    permission_classes = [IsAdminOrOfficer]

    def post(self, request, pk):
        try:
            po = PurchaseOrder.objects.select_related('vendor', 'approval__quotation').get(pk=pk)
        except PurchaseOrder.DoesNotExist:
            return Response({'error': 'PO not found.'}, status=status.HTTP_404_NOT_FOUND)

        if po.status != PurchaseOrder.Status.COMPLETED and po.status != PurchaseOrder.Status.ISSUED:
             # Normally only generated after delivery/completion, but allowing ISSUED for flexibility
             pass

        if hasattr(po, 'invoice'):
            return Response({'error': 'Invoice already exists for this PO.'}, status=status.HTTP_400_BAD_REQUEST)

        invoice = Invoice.objects.create(
            purchase_order=po,
            vendor=po.vendor,
            subtotal=po.total_amount,
            due_date=timezone.now().date() + timedelta(days=30),
            notes=f"Invoice for PO {po.po_number}",
            created_by=request.user
        )

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.INVOICE,
            entity_id=invoice.id,
            action=ActivityLog.Action.CREATED,
            description=f"Invoice generated for PO {po.po_number}",
        )

        return Response({
            'message': f'Invoice {invoice.invoice_number} generated successfully.',
            'invoice': InvoiceSerializer(invoice).data
        }, status=status.HTTP_201_CREATED)


class InvoicePDFView(APIView):
    """
    GET /api/v1/invoices/<id>/pdf/
    Generates and returns an A4 PDF invoice.
    """
    def get(self, request, pk):
        try:
            pdf_bytes = generate_invoice_pdf(pk)
            invoice = Invoice.objects.get(pk=pk)
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="{invoice.invoice_number}.pdf"'
            return response
        except Invoice.DoesNotExist:
            return Response({'error': 'Invoice not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SendInvoiceEmailView(APIView):
    """
    POST /api/v1/invoices/<id>/send/
    Emails the invoice as a PDF to the vendor.
    """
    permission_classes = [IsAdminOrOfficer]

    def post(self, request, pk):
        try:
            invoice = Invoice.objects.get(pk=pk)
            send_invoice_email(pk, request.user)
            
            # Fetch updated invoice
            invoice.refresh_from_db()
            return Response({
                'message': f'Invoice {invoice.invoice_number} sent to vendor via email.',
                'invoice': InvoiceSerializer(invoice).data
            })
        except Invoice.DoesNotExist:
            return Response({'error': 'Invoice not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
