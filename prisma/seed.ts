import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { subDays, startOfDay } from "date-fns";
import Stripe from "stripe";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding started...");

  // 1. Seed Plans
  const plansData = [
    {
      name: "Basic",
      slug: "basic",
      description: "Essential features for individuals and small teams.",
      priceMonthly: 1900, // $19.00
      priceYearly: 19000, // $190.00
      features: [
        "Up to 3 team members",
        "Basic support",
        "API access",
      ],
      apiLimit: 1000,
      storageLimit: 5, // 5 GB
      sortOrder: 0,
    },
    {
      name: "Pro",
      slug: "pro",
      description: "Advanced tools for scaling businesses.",
      priceMonthly: 4900, // $49.00
      priceYearly: 49000, // $490.00
      features: [
        "Unlimited team members",
        "Priority 24/7 support",
        "Advanced analytics",
        "Custom integrations",
      ],
      apiLimit: 50000,
      storageLimit: 50, // 50 GB
      sortOrder: 1,
    },
    {
      name: "Enterprise",
      slug: "enterprise",
      description: "Custom limits and dedicated infrastructure for enterprises.",
      priceMonthly: 14900, // $149.00
      priceYearly: 149000, // $1490.00
      features: [
        "Custom SLA support",
        "Dedicated account manager",
        "SSO & advanced security",
        "Custom limits",
      ],
      apiLimit: 1000000,
      storageLimit: 500, // 500 GB
      sortOrder: 2,
    },
  ];

  let stripe: Stripe | null = null;
  if (process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-01-27.acacia" as any,
    });
    console.log("Stripe secret key found. Plans will be created on Stripe.");
  }

  const seededPlans = [];

  for (const planInfo of plansData) {
    let stripeProductId = `prod_mock_${planInfo.slug}`;
    let stripePriceIdMonthly = `price_mock_${planInfo.slug}_monthly`;
    let stripePriceIdYearly = `price_mock_${planInfo.slug}_yearly`;

    if (stripe) {
      try {
        // Create product on Stripe
        const product = await stripe.products.create({
          name: `${planInfo.name} Plan`,
          description: planInfo.description || undefined,
          metadata: { slug: planInfo.slug },
        });
        stripeProductId = product.id;

        // Create monthly price
        const priceMonthly = await stripe.prices.create({
          product: stripeProductId,
          unit_amount: planInfo.priceMonthly,
          currency: "usd",
          recurring: { interval: "month" },
          metadata: { interval: "month" },
        });
        stripePriceIdMonthly = priceMonthly.id;

        // Create yearly price
        const priceYearly = await stripe.prices.create({
          product: stripeProductId,
          unit_amount: planInfo.priceYearly,
          currency: "usd",
          recurring: { interval: "year" },
          metadata: { interval: "year" },
        });
        stripePriceIdYearly = priceYearly.id;

        console.log(`Created Stripe product and prices for: ${planInfo.name}`);
      } catch (err: any) {
        console.error(`Failed to create Stripe product/prices for ${planInfo.name}:`, err.message);
      }
    }

    const plan = await prisma.plan.upsert({
      where: { slug: planInfo.slug },
      update: {
        name: planInfo.name,
        description: planInfo.description,
        priceMonthly: planInfo.priceMonthly,
        priceYearly: planInfo.priceYearly,
        stripeProductId,
        stripePriceIdMonthly,
        stripePriceIdYearly,
        features: planInfo.features,
        apiLimit: planInfo.apiLimit,
        storageLimit: planInfo.storageLimit,
        sortOrder: planInfo.sortOrder,
      },
      create: {
        name: planInfo.name,
        slug: planInfo.slug,
        description: planInfo.description,
        priceMonthly: planInfo.priceMonthly,
        priceYearly: planInfo.priceYearly,
        stripeProductId,
        stripePriceIdMonthly,
        stripePriceIdYearly,
        features: planInfo.features,
        apiLimit: planInfo.apiLimit,
        storageLimit: planInfo.storageLimit,
        sortOrder: planInfo.sortOrder,
      },
    });

    seededPlans.push(plan);
  }
  console.log(`Seeded ${seededPlans.length} plans.`);

  // 2. Seed Users
  const passwordHash = await bcrypt.hash("password123", 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: "admin@subflow.com" },
    update: { passwordHash, role: Role.SUPER_ADMIN },
    create: {
      email: "admin@subflow.com",
      name: "Admin User",
      passwordHash,
      role: Role.SUPER_ADMIN,
    },
  });
  console.log(`Seeded Super Admin user: ${superAdmin.email}`);

  const regularUser = await prisma.user.upsert({
    where: { email: "user@subflow.com" },
    update: { passwordHash, role: Role.USER },
    create: {
      email: "user@subflow.com",
      name: "Regular User",
      passwordHash,
      role: Role.USER,
    },
  });
  console.log(`Seeded Regular user: ${regularUser.email}`);

  // 3. Seed Mock Subscriptions and Invoices for testing overview charts & billing tables
  const proPlan = seededPlans.find(p => p.slug === "pro")!;
  const basicPlan = seededPlans.find(p => p.slug === "basic")!;

  // Seed subscription for regularUser (active Pro plan)
  const activeSub = await prisma.subscription.upsert({
    where: { stripeSubscriptionId: "sub_mock_active_pro" },
    update: {
      userId: regularUser.id,
      planId: proPlan.id,
      status: "ACTIVE",
      stripePriceId: proPlan.stripePriceIdMonthly,
      billingInterval: "month",
      currentPeriodStart: subDays(new Date(), 10),
      currentPeriodEnd: subDays(new Date(), -20),
    },
    create: {
      userId: regularUser.id,
      planId: proPlan.id,
      status: "ACTIVE",
      stripeSubscriptionId: "sub_mock_active_pro",
      stripePriceId: proPlan.stripePriceIdMonthly,
      billingInterval: "month",
      currentPeriodStart: subDays(new Date(), 10),
      currentPeriodEnd: subDays(new Date(), -20),
    },
  });

  // Seed invoices for regularUser
  await prisma.invoice.upsert({
    where: { stripeInvoiceId: "in_mock_regular_1" },
    update: {
      userId: regularUser.id,
      subscriptionId: activeSub.id,
      amount: proPlan.priceMonthly,
      status: "PAID",
      invoiceUrl: "https://stripe.com/invoice/mock1",
      pdfUrl: "https://stripe.com/invoice/mock1.pdf",
      periodStart: subDays(new Date(), 10),
      periodEnd: subDays(new Date(), -20),
      paidAt: subDays(new Date(), 10),
    },
    create: {
      id: "invoice_mock_reg_1",
      userId: regularUser.id,
      subscriptionId: activeSub.id,
      stripeInvoiceId: "in_mock_regular_1",
      amount: proPlan.priceMonthly,
      status: "PAID",
      invoiceUrl: "https://stripe.com/invoice/mock1",
      pdfUrl: "https://stripe.com/invoice/mock1.pdf",
      periodStart: subDays(new Date(), 10),
      periodEnd: subDays(new Date(), -20),
      paidAt: subDays(new Date(), 10),
    },
  });

  // Seed subscription for adminUser (active Basic plan)
  const activeSubAdmin = await prisma.subscription.upsert({
    where: { stripeSubscriptionId: "sub_mock_active_admin" },
    update: {
      userId: superAdmin.id,
      planId: basicPlan.id,
      status: "ACTIVE",
      stripePriceId: basicPlan.stripePriceIdMonthly,
      billingInterval: "month",
      currentPeriodStart: subDays(new Date(), 15),
      currentPeriodEnd: subDays(new Date(), -15),
    },
    create: {
      userId: superAdmin.id,
      planId: basicPlan.id,
      status: "ACTIVE",
      stripeSubscriptionId: "sub_mock_active_admin",
      stripePriceId: basicPlan.stripePriceIdMonthly,
      billingInterval: "month",
      currentPeriodStart: subDays(new Date(), 15),
      currentPeriodEnd: subDays(new Date(), -15),
    },
  });

  // Seed invoices for adminUser
  await prisma.invoice.upsert({
    where: { stripeInvoiceId: "in_mock_admin_1" },
    update: {
      userId: superAdmin.id,
      subscriptionId: activeSubAdmin.id,
      amount: basicPlan.priceMonthly,
      status: "PAID",
      invoiceUrl: "https://stripe.com/invoice/mock_admin1",
      pdfUrl: "https://stripe.com/invoice/mock_admin1.pdf",
      periodStart: subDays(new Date(), 15),
      periodEnd: subDays(new Date(), -15),
      paidAt: subDays(new Date(), 15),
    },
    create: {
      id: "invoice_mock_adm_1",
      userId: superAdmin.id,
      subscriptionId: activeSubAdmin.id,
      stripeInvoiceId: "in_mock_admin_1",
      amount: basicPlan.priceMonthly,
      status: "PAID",
      invoiceUrl: "https://stripe.com/invoice/mock_admin1",
      pdfUrl: "https://stripe.com/invoice/mock_admin1.pdf",
      periodStart: subDays(new Date(), 15),
      periodEnd: subDays(new Date(), -15),
      paidAt: subDays(new Date(), 15),
    },
  });

  // 4. Seed Usage Records
  console.log("Generating 30 days of usage analytics data...");
  const usageRecords = [];
  for (let i = 29; i >= 0; i--) {
    const date = startOfDay(subDays(new Date(), i));
    
    // Random API calls between 10 and 120 per day
    const apiCallsAdmin = Math.floor(Math.random() * 110) + 10;
    const storageAdmin = 2 * 1024 + Math.floor(Math.random() * 100); // ~2GB

    const apiCallsReg = Math.floor(Math.random() * 2000) + 500;
    const storageReg = 20 * 1024 + Math.floor(Math.random() * 1000); // ~20GB

    usageRecords.push(
      prisma.usageRecord.upsert({
        where: {
          userId_metric_date: {
            userId: superAdmin.id,
            metric: "api_calls",
            date,
          },
        },
        update: { value: apiCallsAdmin },
        create: {
          userId: superAdmin.id,
          metric: "api_calls",
          value: apiCallsAdmin,
          date,
        },
      }),
      prisma.usageRecord.upsert({
        where: {
          userId_metric_date: {
            userId: superAdmin.id,
            metric: "storage_mb",
            date,
          },
        },
        update: { value: storageAdmin },
        create: {
          userId: superAdmin.id,
          metric: "storage_mb",
          value: storageAdmin,
          date,
        },
      }),
      prisma.usageRecord.upsert({
        where: {
          userId_metric_date: {
            userId: regularUser.id,
            metric: "api_calls",
            date,
          },
        },
        update: { value: apiCallsReg },
        create: {
          userId: regularUser.id,
          metric: "api_calls",
          value: apiCallsReg,
          date,
        },
      }),
      prisma.usageRecord.upsert({
        where: {
          userId_metric_date: {
            userId: regularUser.id,
            metric: "storage_mb",
            date,
          },
        },
        update: { value: storageReg },
        create: {
          userId: regularUser.id,
          metric: "storage_mb",
          value: storageReg,
          date,
        },
      })
    );
  }

  await Promise.all(usageRecords);
  console.log("Usage records successfully seeded.");
  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
