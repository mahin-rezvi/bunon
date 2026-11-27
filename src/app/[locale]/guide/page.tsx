import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { GLOSSARY } from "@/content/pages";

export const revalidate = 3600;
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = getDictionary(locale);
  return { title: d.guide.title, description: d.guide.body, alternates: { canonical: `/${locale}/guide` } };
}

export default async function GuidePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const bn = locale === "bn";
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="font-display text-title">{dict.guide.title}</h1>
      <p className="mt-2 text-ink-soft">{dict.guide.body}</p>
      <dl className="mt-10 divide-y divide-line border-y border-line">
        {GLOSSARY.map((g) => (
          <div key={g.termEn} className="grid gap-2 py-5 sm:grid-cols-[12rem_1fr]">
            <dt className="font-display text-xl">{bn ? g.termBn : g.termEn}</dt>
            <dd className="text-ink-soft">{bn ? g.bn : g.en}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
