
import { useCoreState } from '../providers/CoreStateProvider';
import RouteLoadingScreen from './RouteLoadingScreen';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

/**
 * Protected route component that handles authentication checks.
 * Onboarding gating is handled by the AppShell effect (see App.tsx)
 * which redirects between `/onboarding` and the rest of the app based
 * on `onboarding_completed`.
 */
const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { isBootstrapping } = useCoreState();

  if (isBootstrapping) {
    return <RouteLoadingScreen />;
  }

  // Auth bypass: App boots directly into workspace
  return <>{children}</>;
};

export default ProtectedRoute;
