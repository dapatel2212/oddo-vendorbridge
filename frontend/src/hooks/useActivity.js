import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

export const useActivityLogs = (filters) => {
  return useQuery({
    queryKey: ['activityLogs', filters],
    queryFn: async () => {
      const { data } = await api.get('/activity/', { params: filters });
      return data;
    },
  });
};
