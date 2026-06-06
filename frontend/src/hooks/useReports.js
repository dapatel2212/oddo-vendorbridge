import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { useAuthStore } from '../store/authStore';

const isOfficerOrAbove = () => {
  const role = useAuthStore.getState().user?.role;
  return role === 'admin' || role === 'officer' || role === 'approver';
};

export const useSpendByCategory = () => {
  return useQuery({
    queryKey: ['reports', 'spendByCategory'],
    enabled: isOfficerOrAbove(),
    queryFn: async () => {
      const { data } = await api.get('/reports/spend-by-category/');
      return data;
    },
  });
};

export const useTopVendors = () => {
  return useQuery({
    queryKey: ['reports', 'topVendors'],
    enabled: isOfficerOrAbove(),
    queryFn: async () => {
      const { data } = await api.get('/reports/top-vendors/');
      return data;
    },
  });
};

export const useMonthlyTrend = (year) => {
  return useQuery({
    queryKey: ['reports', 'monthlyTrend', year],
    enabled: isOfficerOrAbove(),
    queryFn: async () => {
      const { data } = await api.get('/reports/monthly-trend/', { params: { year } });
      return data;
    },
  });
};
