"""
Invoice routes.
"""
from django.urls import path
from core.views.invoice import InvoiceListView, InvoiceDetailView, InvoicePDFView, SendInvoiceEmailView

urlpatterns = [
    path('', InvoiceListView.as_view(), name='invoice-list'),
    path('<int:pk>/', InvoiceDetailView.as_view(), name='invoice-detail'),
    path('<int:pk>/pdf/', InvoicePDFView.as_view(), name='invoice-pdf'),
    path('<int:pk>/send/', SendInvoiceEmailView.as_view(), name='invoice-send'),
]
