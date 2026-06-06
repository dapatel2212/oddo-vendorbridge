import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export const useQuotations = (filters) => {
  return useQuery({
    queryKey: ['quotations', filters],
    queryFn: async () => {
      const { data } = await api.get('/quotations/', { params: filters });
      return data;
    },
  });
};

export const useCreateQuotation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post('/quotations/', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
    },
  });
};

export const useQuotationComparison = (rfqId) => {
  return useQuery({
    queryKey: ['quotations', 'compare', rfqId],
    queryFn: async () => {
      const { data } = await api.get(`/rfqs/${rfqId}/compare/`);
      return data;
    },
    enabled: !!rfqId,
  });
};
