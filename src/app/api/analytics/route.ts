import { NextResponse } from "next/server";
import { subDays, startOfDay } from "date-fns";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export async function GET(request: Request) {
  const session = await requireAuth();
  const { searchParams } = new URL(request.url);
  const days = parseInt(searchParams.get("days") ?? "30", 10);

  const since = startOfDay(subDays(new Date(), days));

  const records = await prisma.usageRecord.findMany({
    where: {
      userId: session.user.id,
      date: { gte: since },
    },
    orderBy: { date: "asc" },
  });

  const grouped = records.reduce(
    (acc, record) => {
      const key = record.date.toISOString().split("T")[0];
      if (!acc[key]) acc[key] = { date: key, apiCalls: 0, storage: 0 };
      if (record.metric === "api_calls") acc[key].apiCalls += record.value;
      if (record.metric === "storage_mb") acc[key].storage += record.value;
      return acc;
    },
    {} as Record<string, { date: string; apiCalls: number; storage: number }>
  );

  const subscription = await prisma.subscription.findFirst({
    where: {
      userId: session.user.id,
      status: { in: ["ACTIVE", "TRIALING"] },
    },
    include: { plan: true },
  });

  const totals = records.reduce(
    (acc, r) => {
      if (r.metric === "api_calls") acc.apiCalls += r.value;
      if (r.metric === "storage_mb") acc.storage += r.value;
      return acc;
    },
    { apiCalls: 0, storage: 0 }
  );

  return NextResponse.json({
    daily: Object.values(grouped),
    totals,
    limits: {
      apiCalls: subscription?.plan.apiLimit ?? 1000,
      storage: subscription?.plan.storageLimit ?? 5,
    },
  });
}
