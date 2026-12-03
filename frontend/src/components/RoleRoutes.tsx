import { usePermissions } from "@refinedev/core";
import { Navigate, Outlet } from "react-router";
import type { Role } from "@/providers/auth";

const homeFor = (role?: Role | null) => (role === "teacher" ? "/teacher" : "/student");

/** Sends the logged-in user to their own dashboard. */
export function RoleRedirect() {
  const { data: role, isLoading } = usePermissions<Role>({});
  if (isLoading) return null;
  return <Navigate to={homeFor(role)} replace />;
}

/** Blocks a student from /teacher/* and vice versa. */
export function RoleGuard({ role }: { role: Role }) {
  const { data: current, isLoading } = usePermissions<Role>({});
  if (isLoading) return null;
  if (current !== role) return <Navigate to={homeFor(current)} replace />;
  return <Outlet />;
}