import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth";
import type { Role } from "../types";

export function ProtectedRoute({ children, roles }: { children?: JSX.Element; roles?: Role[] }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="layout muted">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return children ?? <Outlet />;
}
