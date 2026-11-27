import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { db } from "@/lib/db";
import { formatBDT } from "@/lib/money";
import { testGatewayProvider } from "@/server/payments/providers/test-gateway";
import { simulateTestPaymentAction } from "@/features/orders/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

/** Development-only stand-in for a hosted payment page. Clearly labelled; moves no money. */
export default async function TestGatewayPage({ params }: { params: Promise<{ locale: string; transactionId: string }> }) {
  const { locale, transactionId } = await params;
  if (!isLocale(locale) || !testGatewayProvider.isAvailable()) notFound();
  const payment = await db.payment.findUnique({ where: { transactionId }, include: { order: { select: { number: true } } } });
  if (!payment || payment.method !== "TEST_GATEWAY") notFound();

  return (
    <div className="container-x flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-md border-2 border-dashed border-burgundy bg-paper p-8">
        <p className="eyebrow text-burgundy">TEST MODE · NO MONEY MOVES</p>
        <h1 className="mt-3 font-display text-3xl">Simulated payment gateway</h1>
        <p className="mt-3 text-sm text-ink-soft">
          This page stands in for a real hosted payment page so the full flow can be tested. Your choice is sent through the same
          signed-callback verification a real provider’s webhook uses. It is disabled when <code>PAYMENTS_MODE=live</code>.
        </p>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Order</dt><dd>{payment.order.number}</dd></div>
          <div className="flex justify-between"><dt>Transaction</dt><dd className="font-mono text-xs">{payment.transactionId}</dd></div>
          <div className="flex justify-between text-base font-medium"><dt>Amount</dt><dd>{formatBDT(payment.amountMinor, locale)}</dd></div>
          <div className="flex justify-between"><dt>Status</dt><dd>{payment.status}</dd></div>
        </dl>
        {payment.status === "PENDING" ? (
          <form action={simulateTestPaymentAction} className="mt-8 grid gap-3">
            <input type="hidden" name="transactionId" value={payment.transactionId} />
            <button name="outcome" value="success" className="btn-primary">Simulate successful payment</button>
            <button name="outcome" value="failure" className="btn-secondary">Simulate failed payment</button>
          </form>
        ) : (
          <p className="mt-8 text-sm">This transaction has already been processed.</p>
        )}
      </div>
    </div>
  );
}
