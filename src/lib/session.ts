import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { hasRole } from "@/lib/roles";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

export async function requireRole(requiredRole: Role) {
  const session = await requireAuth();
  if (!hasRole(session.user.role as Role, requiredRole)) {
    redirect("/dashboard");
  }
  return session;
}
