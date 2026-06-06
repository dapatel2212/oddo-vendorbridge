import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export const useDashboardStats = () => {
  return useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const { data } = await api.get('/reports/dashboard/');
      return data;
    },
  });
};
