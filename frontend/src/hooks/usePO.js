import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export const usePO = (id) => {
  return useQuery({
    queryKey: ['purchaseOrders', id],
    queryFn: async () => {
      const { data } = await api.get(`/purchase-orders/${id}/`);
      return data;
    },
    enabled: !!id,
  });
};

export const useGenerateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (poId) => {
      const { data } = await api.post(`/purchase-orders/${poId}/generate-invoice/`);
      return data;
    },
    onSuccess: (_, poId) => {
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders', poId] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useSendInvoiceEmail = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (invoiceId) => {
      const { data } = await api.post(`/invoices/${invoiceId}/send/`);
      return data;
    },
    onSuccess: (_, invoiceId) => {
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] });
    },
  });
};
