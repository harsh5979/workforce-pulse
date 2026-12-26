import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export function useSession(enabled = true) {
  return useQuery({
    queryKey: ['session'],
    queryFn: api.checkAuth,
    enabled,
    staleTime: 0,
    refetchInterval: 60000,
    refetchOnWindowFocus: 'always',
    retry: false,
  });
}
