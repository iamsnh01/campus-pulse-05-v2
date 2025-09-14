import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { debounce } from '@/utils/performance';

interface OptimizedQueryOptions {
  staleTime?: number;
  cacheTime?: number;
  refetchOnWindowFocus?: boolean;
  retry?: number;
  enabled?: boolean;
  refetchInterval?: number;
}

// Optimized query hook with built-in performance features
export const useOptimizedQuery = <T>(
  queryKey: (string | number)[],
  queryFn: () => Promise<T>,
  options: OptimizedQueryOptions = {}
) => {
  const queryClient = useQueryClient();
  
  const defaultOptions = {
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: true,
    ...options,
  };

  const query = useQuery({
    queryKey,
    queryFn,
    ...defaultOptions,
  });

  // Debounced refetch for search queries
  const debouncedRefetch = useCallback(
    debounce(() => {
      queryClient.invalidateQueries({ queryKey });
    }, 300),
    [queryClient, queryKey]
  );

  // Optimistic update helper
  const optimisticUpdate = useCallback(
    (updater: (oldData: T | undefined) => T) => {
      queryClient.setQueryData(queryKey, updater);
    },
    [queryClient, queryKey]
  );

  // Cache invalidation helper
  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

  // Prefetch helper
  const prefetch = useCallback(
    (data: T) => {
      queryClient.setQueryData(queryKey, data);
    },
    [queryClient, queryKey]
  );

  return {
    ...query,
    debouncedRefetch,
    optimisticUpdate,
    invalidate,
    prefetch,
  };
};

// Paginated query hook
export const usePaginatedQuery = <T>(
  queryKey: (string | number)[],
  queryFn: (page: number, limit: number) => Promise<{ data: T[]; total: number; hasMore: boolean }>,
  options: OptimizedQueryOptions & { page?: number; limit?: number } = {}
) => {
  const { page = 1, limit = 20, ...queryOptions } = options;
  
  const query = useOptimizedQuery(
    [...queryKey, 'page', page, 'limit', limit],
    () => queryFn(page, limit),
    queryOptions
  );

  const hasMore = query.data?.hasMore ?? false;
  const total = query.data?.total ?? 0;
  const data = query.data?.data ?? [];

  return {
    ...query,
    data,
    hasMore,
    total,
    page,
    limit,
  };
};

// Infinite scroll query hook
export const useInfiniteQuery = <T>(
  queryKey: (string | number)[],
  queryFn: (pageParam: number) => Promise<{ data: T[]; nextCursor?: number }>,
  options: OptimizedQueryOptions = {}
) => {
  const queryClient = useQueryClient();
  
  const query = useOptimizedQuery(
    [...queryKey, 'infinite'],
    () => queryFn(1),
    options
  );

  const loadMore = useCallback(async () => {
    if (!query.data?.nextCursor) return;
    
    const nextPageData = await queryFn(query.data.nextCursor);
    
    queryClient.setQueryData(
      [...queryKey, 'infinite'],
      (oldData: any) => ({
        ...oldData,
        data: [...(oldData?.data ?? []), ...nextPageData.data],
        nextCursor: nextPageData.nextCursor,
      })
    );
  }, [query.data?.nextCursor, queryFn, queryClient, queryKey]);

  const data = query.data?.data ?? [];
  const hasMore = !!query.data?.nextCursor;

  return {
    ...query,
    data,
    hasMore,
    loadMore,
  };
};

// Search query hook with debouncing
export const useSearchQuery = <T>(
  queryKey: (string | number)[],
  queryFn: (searchTerm: string) => Promise<T>,
  searchTerm: string,
  options: OptimizedQueryOptions = {}
) => {
  const query = useOptimizedQuery(
    [...queryKey, 'search', searchTerm],
    () => queryFn(searchTerm),
    {
      ...options,
      enabled: searchTerm.length > 0,
    }
  );

  return query;
};

// Cache management utilities
export const useCacheManager = () => {
  const queryClient = useQueryClient();

  const clearCache = useCallback(() => {
    queryClient.clear();
  }, [queryClient]);

  const removeQueries = useCallback(
    (queryKey: (string | number)[]) => {
      queryClient.removeQueries({ queryKey });
    },
    [queryClient]
  );

  const getCacheSize = useCallback(() => {
    return queryClient.getQueryCache().getAll().length;
  }, [queryClient]);

  const getCacheData = useCallback(
    (queryKey: (string | number)[]) => {
      return queryClient.getQueryData(queryKey);
    },
    [queryClient]
  );

  return {
    clearCache,
    removeQueries,
    getCacheSize,
    getCacheData,
  };
};
