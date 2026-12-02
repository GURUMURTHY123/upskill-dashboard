import { useQuery } from '@tanstack/react-query';
import { goalPathSchema } from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useGoalPaths = (studentId: string) =>
  useQuery({
    queryKey: keys.path(studentId),
    queryFn: ({ signal }) =>
      apiFetch(`/students/${studentId}/path`, { schema: z.array(goalPathSchema), signal }),
  });
