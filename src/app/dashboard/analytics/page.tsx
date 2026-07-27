"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardHeader, StatCard } from "@/components/dashboard/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/utils";
import { Activity, Database, TrendingUp } from "lucide-react";

interface AnalyticsData {
  daily: { date: string; apiCalls: number; storage: number }[];
  totals: { apiCalls: number; storage: number };
  limits: { apiCalls: number; storage: number };
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    fetch("/api/analytics?days=30")
      .then((r) => r.json())
      .then(setData);
  }, []);

  async function handleSimulateCall() {
    setSimulating(true);
    try {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metric: "api_calls", value: 100 }),
      });
      if (res.ok) {
        const r = await fetch("/api/analytics?days=30");
        const refreshed = await r.json();
        setData(refreshed);
      } else {
        alert("Failed to simulate API call");
      }
    } catch (err) {
      console.error(err);
      alert("Error simulating API call");
    } finally {
      setSimulating(false);
    }
  }

  const apiUsagePercent = data
    ? Math.min(100, Math.round((data.totals.apiCalls / data.limits.apiCalls) * 100))
    : 0;

  return (
    <div>
      <DashboardHeader
        title="Usage Analytics"
        description="Monitor API calls, storage, and usage trends over time."
        action={
          <Button onClick={handleSimulateCall} disabled={simulating}>
            {simulating ? "Simulating..." : "Simulate API Call (+100)"}
          </Button>
        }
      />

      <div className="grid gap-6 sm:grid-cols-3">
        <StatCard
          title="API Calls (30d)"
          value={formatNumber(data?.totals.apiCalls ?? 0)}
          subtitle={`${apiUsagePercent}% of ${formatNumber(data?.limits.apiCalls ?? 0)} limit`}
          icon={<Activity className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="Storage Used"
          value={`${((data?.totals.storage ?? 0) / 1024).toFixed(1)} GB`}
          subtitle={`Limit: ${data?.limits.storage ?? 5} GB`}
          icon={<Database className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="Usage Trend"
          value={apiUsagePercent > 80 ? "High" : apiUsagePercent > 50 ? "Moderate" : "Low"}
          subtitle="Based on API call volume"
          icon={<TrendingUp className="h-5 w-5 text-brand-500" />}
        />
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>API Calls — Last 30 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            {data?.daily && data.daily.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.daily}>
                  <defs>
                    <linearGradient id="colorApi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(v) =>
                      new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                    }
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    labelFormatter={(v) => new Date(v).toLocaleDateString()}
                    formatter={(value: number) => [formatNumber(value), "API Calls"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="apiCalls"
                    stroke="#6366f1"
                    fillOpacity={1}
                    fill="url(#colorApi)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No usage data yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
