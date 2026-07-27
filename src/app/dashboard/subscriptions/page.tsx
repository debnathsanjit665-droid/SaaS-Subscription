"use client";

import { useEffect, useState } from "react";
import { DashboardHeader } from "@/components/dashboard/sidebar";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface Subscription {
  id: string;
  status: string;
  billingInterval: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  plan: {
    name: string;
    priceMonthly: number;
    priceYearly: number;
  };
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  function loadSubscriptions() {
    fetch("/api/subscriptions")
      .then((r) => r.json())
      .then(setSubscriptions);
  }

  useEffect(() => {
    loadSubscriptions();
  }, []);

  async function handleAction(subscriptionId: string, action: "cancel" | "reactivate") {
    setLoading(subscriptionId);
    await fetch("/api/subscriptions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId, action }),
    });
    setLoading(null);
    loadSubscriptions();
  }

  function formatPrice(cents: number) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(cents / 100);
  }

  return (
    <div>
      <DashboardHeader
        title="Subscriptions"
        description="View and manage your active subscriptions."
      />

      {subscriptions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-slate-500">No subscriptions yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {subscriptions.map((sub) => (
            <Card key={sub.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{sub.plan.name}</CardTitle>
                  <Badge variant={statusBadgeVariant(sub.status)}>{sub.status}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Price</p>
                    <p className="font-medium">
                      {formatPrice(
                        sub.billingInterval === "year"
                          ? sub.plan.priceYearly
                          : sub.plan.priceMonthly
                      )}
                      /{sub.billingInterval}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Current period</p>
                    <p className="font-medium">
                      {formatDate(sub.currentPeriodStart)} – {formatDate(sub.currentPeriodEnd)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Billing</p>
                    <p className="font-medium capitalize">{sub.billingInterval}ly</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Cancellation</p>
                    <p className="font-medium">
                      {sub.cancelAtPeriodEnd ? "At period end" : "—"}
                    </p>
                  </div>
                </div>

                {sub.status === "ACTIVE" && (
                  <div className="mt-4 flex gap-2">
                    {sub.cancelAtPeriodEnd ? (
                      <Button
                        size="sm"
                        onClick={() => handleAction(sub.id, "reactivate")}
                        disabled={loading === sub.id}
                      >
                        Reactivate
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleAction(sub.id, "cancel")}
                        disabled={loading === sub.id}
                      >
                        Cancel at period end
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
