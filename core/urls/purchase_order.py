"""
Purchase Order routes.
"""
from django.urls import path
from core.views.purchase_order import PurchaseOrderListView, PurchaseOrderDetailView, PurchaseOrderIssueView
from core.views.invoice import GenerateInvoiceView

urlpatterns = [
    path('', PurchaseOrderListView.as_view(), name='po-list'),
    path('<int:pk>/', PurchaseOrderDetailView.as_view(), name='po-detail'),
    path('<int:pk>/issue/', PurchaseOrderIssueView.as_view(), name='po-issue'),
    path('<int:pk>/generate-invoice/', GenerateInvoiceView.as_view(), name='po-generate-invoice'),
]
