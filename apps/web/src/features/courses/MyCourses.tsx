import { GraduationCap } from 'lucide-react';
import { Card, SectionHeader } from '@/components/ui/Card';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { CourseCard } from './CourseCard';
import { useCourses } from './api';

export function MyCourses({ studentId }: { studentId: string }) {
  const { data, isPending, error, refetch } = useCourses(studentId);

  return (
    <Card aria-labelledby="my-courses">
      <SectionHeader
        id="my-courses"
        title="My courses"
        description="Progress, and whether they are keeping up."
      />
      {isPending && <SkeletonCard lines={4} />}
      {error && (
        <ErrorState error={error} onRetry={() => void refetch()} title="Could not load courses" />
      )}
      {data && data.length === 0 && (
        <EmptyState
          icon={<GraduationCap className="size-5" aria-hidden />}
          title="Not enrolled in anything yet"
          description="Enrol in a course below to get started."
        />
      )}
      {data && data.length > 0 && (
        <ul className="space-y-3">
          {data.map((course) => (
            <li key={course.courseId} className="animate-rise">
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
