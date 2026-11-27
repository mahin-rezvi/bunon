import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { formatDate } from "@/i18n/format";
import { Badge, Card, PageHeader, Table, inputCls, labelCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveBannerAction } from "@/features/admin/content";

export default async function AdminContent() {
  await requireStaffPage();
  const [banner, articles] = await Promise.all([
    db.banner.findFirst({ where: { placement: "home-hero" }, orderBy: { position: "asc" } }),
    db.article.findMany({ orderBy: { updatedAt: "desc" } }),
  ]);
  const field = (name: string, label: string, value: string | null | undefined, lang?: string) => (
    <div>
      <label htmlFor={`b-${name}`} className={labelCls}>{label}</label>
      <input id={`b-${name}`} name={name} defaultValue={value ?? ""} lang={lang} className={inputCls} />
    </div>
  );

  return (
    <>
      <PageHeader title="Content" />
      {banner ? (
        <Card title="Homepage hero">
          <div className="mb-4 flex items-center gap-4">
            <Image src={banner.imageUrl} alt={banner.imageAltEn} width={240} height={135} className="h-24 w-auto object-cover" />
            <p className="text-xs text-ink-soft">Upload a wide image (≥ 1920 × 1080). Keep the left third calm so the headline stays readable.</p>
          </div>
          <ActionForm action={saveBannerAction} submitLabel="Save hero" className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={banner.id} />
            {field("eyebrowEn", "Eyebrow (EN)", banner.eyebrowEn)}
            {field("eyebrowBn", "Eyebrow (BN)", banner.eyebrowBn, "bn")}
            {field("titleEn", "Headline (EN)", banner.titleEn)}
            {field("titleBn", "Headline (BN)", banner.titleBn, "bn")}
            {field("subtitleEn", "Subtitle (EN)", banner.subtitleEn)}
            {field("subtitleBn", "Subtitle (BN)", banner.subtitleBn, "bn")}
            {field("ctaEn", "Button (EN)", banner.ctaEn)}
            {field("ctaBn", "Button (BN)", banner.ctaBn, "bn")}
            {field("href", "Button link (site path)", banner.href)}
            <div>
              <label htmlFor="b-image" className={labelCls}>Replace image (optional)</label>
              <input id="b-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
            </div>
            {field("imageAltEn", "Image alt (EN)", banner.imageAltEn)}
            {field("imageAltBn", "Image alt (BN)", banner.imageAltBn, "bn")}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={banner.isActive} className="accent-burgundy" />Active</label>
          </ActionForm>
        </Card>
      ) : null}

      <Card title="Journal" className="mt-6">
        <div className="mb-4"><Link href="/admin/content/articles/new" className="btn-primary min-h-10 px-4">New article</Link></div>
        <Table head={["Title", "Slug", "Status", "Published", "Updated"]}>
          {articles.map((a) => (
            <tr key={a.id}>
              <td className="px-3 py-2"><Link href={`/admin/content/articles/${a.id}`} className="underline">{a.titleEn}</Link></td>
              <td className="px-3 py-2 font-mono text-xs">{a.slug}</td>
              <td className="px-3 py-2"><Badge value={a.status} /></td>
              <td className="px-3 py-2 text-ink-soft">{a.publishedAt ? formatDate(a.publishedAt, "en") : "—"}</td>
              <td className="px-3 py-2 text-ink-soft">{formatDate(a.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
