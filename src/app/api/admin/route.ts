import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";

export async function GET() {
  await requireRole(Role.ADMIN);

  const [users, subscriptions, revenue, plans] = await Promise.all([
    prisma.user.count(),
    prisma.subscription.groupBy({
      by: ["status"],
      _count: true,
    }),
    prisma.invoice.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.plan.findMany({
      include: {
        _count: { select: { subscriptions: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const recentUsers = await prisma.user.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      subscriptions: {
        where: { status: { in: ["ACTIVE", "TRIALING"] } },
        include: { plan: true },
        take: 1,
      },
    },
  });

  return NextResponse.json({
    stats: {
      totalUsers: users,
      subscriptionsByStatus: subscriptions,
      totalRevenue: revenue._sum.amount ?? 0,
      totalInvoices: revenue._count,
    },
    plans,
    recentUsers,
  });
}

export async function PATCH(request: Request) {
  await requireRole(Role.SUPER_ADMIN);

  const { userId, role } = await request.json();

  if (!userId || !role || !Object.values(Role).includes(role)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, email: true, role: true },
  });

  return NextResponse.json(user);
}
