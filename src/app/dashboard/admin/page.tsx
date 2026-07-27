"use client";

import { useEffect, useState } from "react";
import { DashboardHeader, StatCard } from "@/components/dashboard/sidebar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/roles";
import { formatDate, formatNumber } from "@/lib/utils";
import { DollarSign, Package, Users } from "lucide-react";
import { Role } from "@prisma/client";
import { useSession } from "next-auth/react";

interface AdminData {
  stats: {
    totalUsers: number;
    totalRevenue: number;
    totalInvoices: number;
    subscriptionsByStatus: { status: string; _count: number }[];
  };
  plans: {
    id: string;
    name: string;
    _count: { subscriptions: number };
  }[];
  recentUsers: {
    id: string;
    email: string;
    name: string | null;
    role: Role;
    createdAt: string;
    subscriptions: { plan: { name: string } }[];
  }[];
}

export default function AdminPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<AdminData | null>(null);
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    fetch("/api/admin")
      .then((r) => r.json())
      .then(setData);
  }, []);

  async function updateRole(userId: string, role: Role) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    const refreshed = await fetch("/api/admin").then((r) => r.json());
    setData(refreshed);
  }

  function formatPrice(cents: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(cents / 100);
  }

  const activeSubs =
    data?.stats.subscriptionsByStatus.find((s) => s.status === "ACTIVE")?._count ?? 0;

  return (
    <div>
      <DashboardHeader
        title="Admin Panel"
        description="Manage users, view platform metrics, and configure roles."
      />

      <div className="grid gap-6 sm:grid-cols-3">
        <StatCard
          title="Total Users"
          value={formatNumber(data?.stats.totalUsers ?? 0)}
          icon={<Users className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="Active Subscriptions"
          value={formatNumber(activeSubs)}
          icon={<Package className="h-5 w-5 text-brand-500" />}
        />
        <StatCard
          title="Total Revenue"
          value={formatPrice(data?.stats.totalRevenue ?? 0)}
          subtitle={`${data?.stats.totalInvoices ?? 0} invoices`}
          icon={<DollarSign className="h-5 w-5 text-brand-500" />}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Plan Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data?.plans.map((plan) => (
                <div key={plan.id} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{plan.name}</span>
                  <Badge>{plan._count.subscriptions} subscribers</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data?.recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium">{user.name ?? user.email}</p>
                    <p className="text-xs text-slate-400">
                      {user.subscriptions[0]?.plan.name ?? "No plan"} ·{" "}
                      {formatDate(user.createdAt)}
                    </p>
                  </div>
                  {isSuperAdmin ? (
                    <select
                      value={user.role}
                      onChange={(e) => updateRole(user.id, e.target.value as Role)}
                      className="rounded border border-slate-200 px-2 py-1 text-xs"
                    >
                      {Object.entries(ROLE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Badge variant="info">{ROLE_LABELS[user.role]}</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
