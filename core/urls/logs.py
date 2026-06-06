"""
Activity Log URLs.
"""
from django.urls import path
from core.views.logs import ActivityLogListView

urlpatterns = [
    path('', ActivityLogListView.as_view(), name='activity-list'),
]
