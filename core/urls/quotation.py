"""
Quotation URL routes — /api/v1/quotations/
"""

from django.urls import path
from core.views.quotation import (
    QuotationListCreateView,
    QuotationDetailView,
    QuotationSubmitView,
    QuotationsByRFQView,
)

urlpatterns = [
    path('', QuotationListCreateView.as_view(), name='quotation-list-create'),
    path('<int:pk>/', QuotationDetailView.as_view(), name='quotation-detail'),
    path('<int:pk>/submit/', QuotationSubmitView.as_view(), name='quotation-submit'),
    path('by-rfq/<int:rfq_id>/', QuotationsByRFQView.as_view(), name='quotations-by-rfq'),
]
