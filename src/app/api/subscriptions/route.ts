import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { stripe } from "@/lib/stripe";

export async function GET() {
  const session = await requireAuth();

  const subscriptions = await prisma.subscription.findMany({
    where: { userId: session.user.id },
    include: { plan: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(subscriptions);
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const { subscriptionId, action } = await request.json();

    const subscription = await prisma.subscription.findFirst({
      where: { id: subscriptionId, userId: session.user.id },
    });

    if (!subscription?.stripeSubscriptionId) {
      return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
    }

    if (action === "cancel") {
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { cancelAtPeriodEnd: true },
      });
    } else if (action === "reactivate") {
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: false,
      });
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { cancelAtPeriodEnd: false },
      });
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Subscription update error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
