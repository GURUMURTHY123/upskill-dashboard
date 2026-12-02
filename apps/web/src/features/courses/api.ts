import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  availableCourseSchema,
  studentCourseSchema,
  type AvailableCourse,
  type StudentCourse,
} from '@upskill/contracts';
import { z } from 'zod';
import { apiFetch, getQueryAbortSignal } from '@/lib/api';
import { keys } from '@/lib/query-keys';

export const useCourses = (studentId: string) =>
  useQuery({
    queryKey: keys.courses(studentId),
    queryFn: (context) =>
      apiFetch(`/students/${studentId}/courses`, {
        schema: z.array(studentCourseSchema),
        signal: getQueryAbortSignal(context),
      }),
  });

export const useAvailableCourses = (studentId: string) =>
  useQuery({
    queryKey: keys.available(studentId),
    queryFn: (context) =>
      apiFetch(`/students/${studentId}/courses/available`, {
        schema: z.array(availableCourseSchema),
        signal: getQueryAbortSignal(context),
      }),
  });

/**
 * Enrol, and update the screen.
 *
 * The API returns the new course row, so it goes into the cache immediately and the
 * learner's list changes before any refetch finishes. Then everything the enrolment
 * can affect (the recommendation, the path, the picker, the coach queue) is refreshed.
 */
export function useEnroll(studentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) =>
      apiFetch(`/students/${studentId}/enrollments`, {
        method: 'POST',
        body: { courseId },
        schema: studentCourseSchema,
      }),
    onSuccess: (row) => {
      queryClient.setQueryData<StudentCourse[]>(keys.courses(studentId), (current) =>
        current ? [...current, row] : [row],
      );
      queryClient.setQueryData<AvailableCourse[]>(keys.available(studentId), (current) =>
        current?.filter((c) => c.courseId !== row.courseId),
      );
      void queryClient.invalidateQueries({ queryKey: keys.learner(studentId) });
      void queryClient.invalidateQueries({ queryKey: keys.learners });
      void queryClient.invalidateQueries({ queryKey: keys.riskQueue });
    },
  });
}
