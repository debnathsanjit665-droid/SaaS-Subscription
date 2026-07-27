import Link from "next/link";
import { ArrowRight, BarChart3, CreditCard, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Zap,
    title: "Subscription Plans",
    description: "Flexible plans with seamless upgrades and downgrades powered by Stripe.",
  },
  {
    icon: CreditCard,
    title: "Automated Billing",
    description: "Recurring invoices, payment retries, and webhook-driven sync.",
  },
  {
    icon: BarChart3,
    title: "Usage Analytics",
    description: "Track API calls, storage, and limits with real-time dashboards.",
  },
  {
    icon: Shield,
    title: "Role-Based Admin",
    description: "Admin and super-admin roles with granular access control.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold">SubFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Sign in</Button>
            </Link>
            <Link href="/register">
              <Button>Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <h1 className="text-5xl font-bold tracking-tight text-slate-900">
            SaaS Subscription
            <br />
            <span className="text-brand-600">Management Platform</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
            Manage plans, automate billing, track usage, and control access — all in one
            scalable platform built with Next.js, PostgreSQL, and Stripe.
          </p>
          <div className="mt-10 flex justify-center gap-4">
            <Link href="/register">
              <Button size="lg">
                Start free trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline">
                View dashboard
              </Button>
            </Link>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-24">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-center text-3xl font-bold text-slate-900">
              Everything you need to run subscriptions
            </h2>
            <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-slate-200 p-6 transition-shadow hover:shadow-md"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
                      <Icon className="h-5 w-5 text-brand-600" />
                    </div>
                    <h3 className="mt-4 font-semibold text-slate-900">{feature.title}</h3>
                    <p className="mt-2 text-sm text-slate-600">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        SubFlow — Built with Next.js, PostgreSQL & Stripe
      </footer>
    </div>
  );
}
