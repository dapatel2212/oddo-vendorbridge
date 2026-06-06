"""
Vendor URL routes — /api/v1/vendors/
"""

from django.urls import path
from core.views.vendor import (
    VendorListCreateView,
    VendorDetailView,
    VendorStatusView,
    VendorDropdownView,
)

urlpatterns = [
    path('', VendorListCreateView.as_view(), name='vendor-list-create'),
    path('dropdown/', VendorDropdownView.as_view(), name='vendor-dropdown'),
    path('<int:pk>/', VendorDetailView.as_view(), name='vendor-detail'),
    path('<int:pk>/status/', VendorStatusView.as_view(), name='vendor-status'),
]
