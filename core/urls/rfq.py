"""
RFQ URL routes — /api/v1/rfqs/
"""

from django.urls import path
from core.views.rfq import (
    RFQListCreateView,
    RFQDetailView,
    RFQSendView,
    RFQCloseView,
)
from core.views.quotation import QuotationComparisonView

urlpatterns = [
    path('', RFQListCreateView.as_view(), name='rfq-list-create'),
    path('<int:pk>/', RFQDetailView.as_view(), name='rfq-detail'),
    path('<int:pk>/send/', RFQSendView.as_view(), name='rfq-send'),
    path('<int:pk>/close/', RFQCloseView.as_view(), name='rfq-close'),
    path('<int:pk>/compare/', QuotationComparisonView.as_view(), name='rfq-compare'),
]
