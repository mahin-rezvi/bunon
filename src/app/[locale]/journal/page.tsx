import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getPublishedArticles } from "@/server/catalog/queries";
import { JournalTeaser } from "@/components/home/ReviewsAndJournal";

export const revalidate = 600;
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return { title: d.journal.title, description: d.journal.body, alternates: { canonical: `/${locale}/journal` } };
}

export default async function JournalPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const articles = await getPublishedArticles();
  return (
    <>
      <header className="container-x pt-12">
        <h1 className="font-display text-display">{dict.journal.title}</h1>
        <p className="mt-2 text-ink-soft">{dict.journal.body}</p>
      </header>
      <JournalTeaser locale={locale} dict={dict} articles={articles} heading={false} />
    </>
  );
}
