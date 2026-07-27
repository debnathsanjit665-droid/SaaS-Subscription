import Link from "next/link";
import { CreditCard, Package, TrendingUp, Users } from "lucide-react";
import { DashboardHeader, StatCard } from "@/components/dashboard/sidebar";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { formatCurrency } from "@/lib/stripe";
import { formatDate, formatNumber } from "@/lib/utils";
import { requireAuth } from "@/lib/session";

export default async function DashboardPage() {
  const session = await requireAuth();
  const userId = session.user.id;

  const [subscription, invoices, usageTotal] = await Promise.all([
    prisma.subscription.findFirst({
      where: { userId, status: { in: ["ACTIVE", "TRIALING"] } },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.usageRecord.aggregate({
      where: { userId, metric: "api_calls" },
      _sum: { value: true },
    }),
  ]);

  const totalSpent = invoices
    .filter((i) => i.status === "PAID")
    .reduce((sum, i) => sum + i.amount, 0);

  return (
    <div>
      <DashboardHeader
        title={`Welcome back, ${session.user.name?.split(" ")[0] ?? "there"}`}
        description="Here's an overview of your subscription and usage."
        action={
          !subscription ? (
            <Link href="/dashboard/plans">
              <Button>Choose a plan</Button>
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Current Plan"
          value={subscription?.plan.name ?? "None"}
          subtitle={subscription ? subscription.status : "No active subscription"}
          icon={<Package className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="API Calls"
          value={formatNumber(usageTotal._sum.value ?? 0)}
          subtitle={`Limit: ${formatNumber(subscription?.plan.apiLimit ?? 1000)}`}
          icon={<TrendingUp className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="Total Spent"
          value={formatCurrency(totalSpent)}
          subtitle={`${invoices.filter((i) => i.status === "PAID").length} invoices paid`}
          icon={<CreditCard className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="Next Billing"
          value={subscription?.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : "—"}
          subtitle={subscription?.billingInterval === "year" ? "Yearly" : "Monthly"}
          icon={<Users className="h-5 w-5 text-brand-500" />}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active Subscription</CardTitle>
          </CardHeader>
          <CardContent>
            {subscription ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Plan</span>
                  <span className="font-medium">{subscription.plan.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Status</span>
                  <Badge variant={statusBadgeVariant(subscription.status)}>
                    {subscription.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Price</span>
                  <span className="font-medium">
                    {formatCurrency(
                      subscription.billingInterval === "year"
                        ? subscription.plan.priceYearly
                        : subscription.plan.priceMonthly
                    )}
                    /{subscription.billingInterval}
                  </span>
                </div>
                <Link href="/dashboard/subscriptions">
                  <Button variant="outline" size="sm" className="mt-2 w-full">
                    Manage subscription
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="py-6 text-center">
                <p className="text-sm text-slate-500">No active subscription</p>
                <Link href="/dashboard/plans">
                  <Button size="sm" className="mt-4">
                    Browse plans
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            {invoices.length > 0 ? (
              <div className="space-y-3">
                {invoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium">{formatCurrency(invoice.amount)}</p>
                      <p className="text-xs text-slate-400">{formatDate(invoice.createdAt)}</p>
                    </div>
                    <Badge variant={statusBadgeVariant(invoice.status)}>{invoice.status}</Badge>
                  </div>
                ))}
                <Link href="/dashboard/billing">
                  <Button variant="ghost" size="sm" className="w-full">
                    View all invoices
                  </Button>
                </Link>
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-slate-500">No invoices yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
