import { MousePointerClick } from 'lucide-react';
import { Outlet, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/ui/States';
import { cn } from '@/lib/cn';
import { LearnerPicker } from './LearnerPicker';

/**
 * Wide screens: picker on the left, learner on the right.
 * Phones: the picker is the page; choosing a learner replaces it (the back link returns).
 */
export function LearnersLayout() {
  const { studentId } = useParams();
  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <aside className={cn(studentId ? 'hidden lg:block' : 'block')}>
        <LearnerPicker />
      </aside>
      <div className={cn('min-w-0', !studentId ? 'hidden lg:block' : 'block')}>
        <Outlet />
      </div>
    </div>
  );
}

export function SelectLearnerHint() {
  return (
    <EmptyState
      icon={<MousePointerClick className="size-5" aria-hidden />}
      title="Pick a learner"
      description="Choose someone from the list to see their courses, what to do next, and your notes."
    />
  );
}
