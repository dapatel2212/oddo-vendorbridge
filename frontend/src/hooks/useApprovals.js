import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export const useApprovals = (filters) => {
  return useQuery({
    queryKey: ['approvals', filters],
    queryFn: async () => {
      const { data } = await api.get('/approvals/', { params: filters });
      return data;
    },
  });
};

export const useApproval = (id) => {
  return useQuery({
    queryKey: ['approvals', id],
    queryFn: async () => {
      const { data } = await api.get(`/approvals/${id}/`);
      return data;
    },
    enabled: !!id,
  });
};

export const useApprovalAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, remarks }) => {
      const { data } = await api.patch(`/approvals/${id}/action/`, { action, remarks });
      return data;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      queryClient.invalidateQueries({ queryKey: ['approvals', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};
