import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useAuth } from './AuthProvider';

export function RequireAuth() {
  const { coach, restoring } = useAuth();
  const location = useLocation();
  if (restoring) {
    return (
      <div className="mx-auto max-w-md p-6">
        <SkeletonCard />
      </div>
    );
  }
  if (!coach) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
