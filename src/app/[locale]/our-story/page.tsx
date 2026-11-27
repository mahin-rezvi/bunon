import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { OUR_STORY } from "@/content/pages";
import { RichText } from "@/components/ui/RichText";

export const revalidate = 3600;
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: locale === "bn" ? OUR_STORY.titleBn : OUR_STORY.titleEn, alternates: { canonical: `/${locale}/our-story` } };
}

export default async function OurStoryPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const bn = locale === "bn";
  return (
    <article>
      <div className="relative h-[40vh] min-h-64 overflow-hidden">
        <Image src="/demo/covers/our-story.webp" alt="" fill sizes="100vw" fetchPriority="high" loading="eager" className="object-cover" />
      </div>
      <div className="container-x max-w-3xl py-14">
        <h1 className="font-display text-display">{bn ? OUR_STORY.titleBn : OUR_STORY.titleEn}</h1>
        <div className="woven-rule my-8 w-40" aria-hidden />
        <RichText text={bn ? OUR_STORY.bodyBn : OUR_STORY.bodyEn} className="prose-saree text-lg" />
      </div>
    </article>
  );
}
