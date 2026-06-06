"""
User management views — Admin only.
List all users, update role/status, deactivate.
"""
from rest_framework import generics, status, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from core.models import User, ActivityLog
from core.serializers.auth import UserProfileSerializer
from core.utils.permissions import IsAdmin


class UserListView(generics.ListAPIView):
    """
    GET  /api/v1/users/        — Admin: list all users
    """
    serializer_class = UserProfileSerializer
    permission_classes = [IsAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['email', 'first_name', 'last_name']
    ordering_fields = ['created_at', 'role']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = User.objects.all()
        role = self.request.query_params.get('role')
        is_active = self.request.query_params.get('is_active')
        if role:
            qs = qs.filter(role=role)
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() == 'true')
        return qs


class UserDetailView(APIView):
    """
    GET   /api/v1/users/<id>/       — Admin: get user detail
    PATCH /api/v1/users/<id>/       — Admin: update role / active status
    DELETE /api/v1/users/<id>/      — Admin: deactivate (soft delete)
    """
    permission_classes = [IsAdmin]

    def get_object(self, pk):
        try:
            return User.objects.get(pk=pk)
        except User.DoesNotExist:
            return None

    def get(self, request, pk):
        user = self.get_object(pk)
        if not user:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(UserProfileSerializer(user).data)

    def patch(self, request, pk):
        user = self.get_object(pk)
        if not user:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        allowed_fields = {'role', 'is_active', 'first_name', 'last_name'}
        update_fields = []

        for field in allowed_fields:
            if field in request.data:
                setattr(user, field, request.data[field])
                update_fields.append(field)

        if not update_fields:
            return Response({'error': 'No valid fields to update.'}, status=status.HTTP_400_BAD_REQUEST)

        user.save(update_fields=update_fields)

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.USER,
            entity_id=user.id,
            action=ActivityLog.Action.UPDATED,
            description=f'User {user.email} updated by admin: {", ".join(update_fields)}',
        )

        return Response(UserProfileSerializer(user).data)

    def delete(self, request, pk):
        user = self.get_object(pk)
        if not user:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
        if user == request.user:
            return Response({'error': 'Cannot deactivate your own account.'}, status=status.HTTP_400_BAD_REQUEST)

        user.is_active = False
        user.save(update_fields=['is_active'])

        ActivityLog.objects.create(
            user=request.user,
            entity_type=ActivityLog.EntityType.USER,
            entity_id=user.id,
            action=ActivityLog.Action.UPDATED,
            description=f'User {user.email} deactivated by admin.',
        )

        return Response({'message': f'User {user.email} deactivated.'})
