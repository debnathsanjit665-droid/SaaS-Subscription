"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardHeader } from "@/components/dashboard/sidebar";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

interface Invoice {
  id: string;
  amount: number;
  currency: string;
  status: string;
  invoiceUrl: string | null;
  pdfUrl: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: string | null;
  createdAt: string;
}

export default function BillingPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalSuccess, setPortalSuccess] = useState(false);

  useEffect(() => {
    fetch("/api/invoices")
      .then((r) => r.json())
      .then(setInvoices);
      
    if (typeof window !== "undefined" && window.location.search.includes("portal_success")) {
      setPortalSuccess(true);
    }
  }, []);

  async function handleOpenPortal() {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error ?? "Failed to open billing portal");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    } finally {
      setPortalLoading(false);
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
        title="Billing & Invoices"
        description="View your payment history and download invoices."
        action={
          <Button onClick={handleOpenPortal} disabled={portalLoading}>
            {portalLoading ? "Loading..." : "Manage Billing"}
          </Button>
        }
      />

      {portalSuccess && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 shadow-sm flex items-center gap-2">
          <span>✅</span>
          <span><strong>Billing Portal Redirect Fallback:</strong> Local mock customer billing portal simulated successfully. Stripe keys are currently in sandbox mode.</span>
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Period</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-500">
                      No invoices yet
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b border-slate-50 last:border-0">
                      <td className="px-6 py-4 text-sm">{formatDate(invoice.createdAt)}</td>
                      <td className="px-6 py-4 text-sm font-medium">
                        {formatPrice(invoice.amount)}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {invoice.periodStart && invoice.periodEnd
                          ? `${formatDate(invoice.periodStart)} – ${formatDate(invoice.periodEnd)}`
                          : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={statusBadgeVariant(invoice.status)}>
                          {invoice.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {invoice.invoiceUrl && (
                            <a
                              href={invoice.invoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700"
                            >
                              View <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {invoice.pdfUrl && (
                            <a
                              href={invoice.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700"
                            >
                              PDF <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
