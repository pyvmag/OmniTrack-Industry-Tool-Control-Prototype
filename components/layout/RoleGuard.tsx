"use client";

import type { UserRole } from "@prisma/client";

interface Props {
  session: { role: UserRole };
  allowed: UserRole[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({ session, allowed, children, fallback = null }: Props) {
  if (!allowed.includes(session.role)) return <>{fallback}</>;
  return <>{children}</>;
}
