"""
Approval URL routes.
"""
from django.urls import path
from core.views.approval import ApprovalListView, ApprovalDetailView, ApprovalActionView

urlpatterns = [
    path('', ApprovalListView.as_view(), name='approval-list'),
    path('<int:pk>/', ApprovalDetailView.as_view(), name='approval-detail'),
    path('<int:pk>/action/', ApprovalActionView.as_view(), name='approval-action'),
]
