"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardHeader } from "@/components/dashboard/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatNumber } from "@/lib/utils";

interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
  apiLimit: number;
  storageLimit: number;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [interval, setInterval] = useState<"month" | "year">("month");
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/plans")
      .then((r) => r.json())
      .then(setPlans);
  }, []);

  async function handleSubscribe(planId: string) {
    setLoading(planId);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId, interval }),
    });
    const data = await res.json();
    setLoading(null);

    if (data.url) {
      window.location.href = data.url;
    }
  }

  function formatPrice(cents: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(cents / 100);
  }

  return (
    <div>
      <DashboardHeader
        title="Subscription Plans"
        description="Choose the plan that fits your needs. Upgrade or downgrade anytime."
        action={
          <div className="flex rounded-lg border border-slate-200 p-1">
            <button
              onClick={() => setInterval("month")}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
                interval === "month" ? "bg-brand-600 text-white" : "text-slate-600"
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setInterval("year")}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
                interval === "year" ? "bg-brand-600 text-white" : "text-slate-600"
              )}
            >
              Yearly
            </button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan, index) => {
          const price = interval === "year" ? plan.priceYearly : plan.priceMonthly;
          const isPopular = index === 1;

          return (
            <Card
              key={plan.id}
              className={cn("relative", isPopular && "border-brand-500 shadow-md ring-1 ring-brand-500")}
            >
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-0.5 text-xs font-medium text-white">
                  Most Popular
                </div>
              )}
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                {plan.description && (
                  <p className="text-sm text-slate-500">{plan.description}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="mb-6">
                  <span className="text-4xl font-bold">{formatPrice(price)}</span>
                  <span className="text-slate-500">/{interval}</span>
                </div>

                <ul className="mb-6 space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      {feature}
                    </li>
                  ))}
                  <li className="flex items-start gap-2 text-sm text-slate-500">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {formatNumber(plan.apiLimit)} API calls/mo
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-500">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {plan.storageLimit} GB storage
                  </li>
                </ul>

                <Button
                  className="w-full"
                  variant={isPopular ? "primary" : "outline"}
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={loading === plan.id}
                >
                  {loading === plan.id ? "Redirecting..." : "Subscribe"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
