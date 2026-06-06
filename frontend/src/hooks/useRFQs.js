import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export const useRFQs = (filters) => {
  return useQuery({
    queryKey: ['rfqs', filters],
    queryFn: async () => {
      // Strip empty string values — Django filter rejects empty choice fields
      const cleanParams = Object.fromEntries(
        Object.entries(filters || {}).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
      );
      const { data } = await api.get('/rfqs/', { params: cleanParams });
      return data;
    },
  });
};

export const useRFQ = (id) => {
  return useQuery({
    queryKey: ['rfqs', id],
    queryFn: async () => {
      const { data } = await api.get(`/rfqs/${id}/`);
      return data;
    },
    enabled: !!id,
  });
};

export const useCreateRFQ = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rfqData) => {
      const { data } = await api.post('/rfqs/', rfqData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useSendRFQ = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.post(`/rfqs/${id}/send/`);
      return data;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
      queryClient.invalidateQueries({ queryKey: ['rfqs', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};
