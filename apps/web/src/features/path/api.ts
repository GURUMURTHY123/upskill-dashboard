import { useQuery } from '@tanstack/react-query';
import { goalPathSchema } from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch, getQueryAbortSignal } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useGoalPaths = (studentId: string) =>
  useQuery({
    queryKey: keys.path(studentId),
    queryFn: (context) =>
      apiFetch(`/students/${studentId}/path`, {
        schema: z.array(goalPathSchema),
        signal: getQueryAbortSignal(context),
      }),
  });
