import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/server/auth/session";
import { getViewableOrder } from "@/server/orders/access";
import { OrderDetail } from "@/components/account/OrderDetail";

export default async function AccountOrderPage({ params }: { params: Promise<{ locale: string; number: string }> }) {
  const { locale, number } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireUser(`/${locale}/account/orders/${number}`);
  const order = await getViewableOrder(number);
  if (!order || order.userId !== user.id) notFound();
  return <OrderDetail order={order} locale={locale} dict={getDictionary(locale)} />;
}
