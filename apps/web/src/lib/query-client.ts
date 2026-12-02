import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        refetchOnWindowFocus: false,
        // A 4xx will not fix itself by asking again. Only retry network blips and server errors.
        retry: (failureCount, error) => {
          const permanent = error instanceof ApiError && error.status >= 400 && error.status < 500;
          return !permanent && failureCount < 2;
        },
      },
    },
  });
}
