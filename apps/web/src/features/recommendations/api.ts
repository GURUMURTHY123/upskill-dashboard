import { useQuery } from '@tanstack/react-query';
import { recommendationResponseSchema } from '@upskill/contracts';
import { apiFetch, getQueryAbortSignal } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useRecommendation = (studentId: string) =>
  useQuery({
    queryKey: keys.recommendation(studentId),
    queryFn: (context) =>
      apiFetch(`/students/${studentId}/recommendation`, {
        schema: recommendationResponseSchema,
        signal: getQueryAbortSignal(context),
      }),
  });
