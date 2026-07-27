import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { z } from "zod";

const usageSchema = z.object({
  metric: z.enum(["api_calls", "storage_mb"]),
  value: z.number().int().positive(),
});

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = usageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { metric, value } = parsed.data;
    const date = new Date();
    date.setHours(0, 0, 0, 0);

    const record = await prisma.usageRecord.upsert({
      where: {
        userId_metric_date: {
          userId: session.user.id,
          metric,
          date,
        },
      },
      update: {
        value: { increment: value },
      },
      create: {
        userId: session.user.id,
        metric,
        value,
        date,
      },
    });

    return NextResponse.json(record);
  } catch (error) {
    console.error("Usage record error:", error);
    return NextResponse.json({ error: "Failed to record usage" }, { status: 500 });
  }
}
