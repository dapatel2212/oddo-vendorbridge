"""
Activity Log serializers.
"""
from rest_framework import serializers
from core.models import ActivityLog

class ActivityLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    entity_type_display = serializers.CharField(source='get_entity_type_display', read_only=True)

    class Meta:
        model = ActivityLog
        fields = [
            'id', 'user', 'user_name', 'entity_type', 'entity_type_display',
            'entity_id', 'action', 'action_display', 'description',
            'metadata', 'ip_address', 'timestamp'
        ]
