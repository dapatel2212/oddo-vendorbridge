"""
Activity Log views.
"""
from rest_framework import generics, filters
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from django_filters import rest_framework as django_filters

from core.models import ActivityLog
from core.serializers.logs import ActivityLogSerializer

class ActivityLogFilter(django_filters.FilterSet):
    start_date = django_filters.DateFilter(field_name="created_at", lookup_expr='gte')
    end_date = django_filters.DateFilter(field_name="created_at", lookup_expr='lte')

    class Meta:
        model = ActivityLog
        fields = ['entity_type', 'action', 'user']

class ActivityLogListView(generics.ListAPIView):
    """
    GET /api/v1/activity/
    Admin/Officer/Approver: all logs.
    Vendor: only their own actions.
    """
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = ActivityLogFilter
    search_fields = ['description']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        qs = ActivityLog.objects.select_related('user').all()
        if user.role == 'vendor':
            qs = qs.filter(user=user)
        return qs
