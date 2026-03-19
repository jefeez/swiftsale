import { useLayoutEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { usePOSStore } from '@/stores/posStore';
import { useAuthStore } from '@/stores/authStore';
import { anyStaffHasLoginCredentials } from '@/lib/staffCredentials';

/**
 * Protege rotas quando existe ao menos um usuário com login/senha.
 * Caso contrário, permite acesso livre até alguém configurar credenciais em Equipe.
 */
export function ProtectedRoute() {
  const location = useLocation();
  const [ready, setReady] = useState(false);
  const loadStaff = usePOSStore((s) => s.loadStaff);
  const staff = usePOSStore((s) => s.staff);
  const user = useAuthStore((s) => s.user);
  const validateSessionAgainstStaff = useAuthStore((s) => s.validateSessionAgainstStaff);

  useLayoutEffect(() => {
    loadStaff();
    setReady(true);
  }, [loadStaff]);

  useLayoutEffect(() => {
    if (!ready) return;
    validateSessionAgainstStaff(staff);
  }, [ready, staff, validateSessionAgainstStaff]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const needAuth = anyStaffHasLoginCredentials(staff);
  if (needAuth && !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
