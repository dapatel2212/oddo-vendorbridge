"""
core.urls — URL routing for VendorBridge API v1.

All endpoint registrations go here.
"""

from django.urls import path, include

app_name = 'core'

urlpatterns = [
    # Auth endpoints
    path('auth/', include('core.urls.auth')),

    # Vendor endpoints
    path('vendors/', include('core.urls.vendor')),

    # RFQ endpoints
    path('rfqs/', include('core.urls.rfq')),

    # Quotation endpoints
    path('quotations/', include('core.urls.quotation')),

    # Approval endpoints
    path('approvals/', include('core.urls.approval')),

    # Purchase Order endpoints
    path('purchase-orders/', include('core.urls.purchase_order')),

    # Invoice endpoints
    path('invoices/', include('core.urls.invoice')),

    # Activity Log endpoints
    path('activity/', include('core.urls.logs')),

    # Reports/Dashboard endpoints
    path('reports/', include('core.urls.reports')),

    # User management endpoints (admin only)
    path('users/', include('core.urls.users')),
]
