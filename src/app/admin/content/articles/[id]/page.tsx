import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { Card, PageHeader, inputCls, labelCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveArticleAction } from "@/features/admin/content";

export default async function AdminArticle({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage();
  const { id } = await params;
  const a = id === "new" ? null : await db.article.findUnique({ where: { id } });
  if (id !== "new" && !a) notFound();

  const input = (name: string, label: string, value: string | null | undefined, lang?: string) => (
    <div><label htmlFor={`a-${name}`} className={labelCls}>{label}</label><input id={`a-${name}`} name={name} defaultValue={value ?? ""} lang={lang} className={inputCls} /></div>
  );
  const area = (name: string, label: string, value: string | null | undefined, rows: number, lang?: string) => (
    <div><label htmlFor={`a-${name}`} className={labelCls}>{label}</label><textarea id={`a-${name}`} name={name} defaultValue={value ?? ""} rows={rows} lang={lang} className={`${inputCls} min-h-0 font-mono text-xs`} /></div>
  );

  return (
    <>
      <PageHeader title={a ? a.titleEn : "New article"} />
      <Card>
        <p className="mb-4 text-xs text-ink-soft">Body format: separate paragraphs with a blank line; start a line with “## ” for a sub-heading. HTML is not rendered.</p>
        <ActionForm action={saveArticleAction} submitLabel="Save article" className="grid gap-4 lg:grid-cols-2">
          {a ? <input type="hidden" name="id" value={a.id} /> : null}
          {input("slug", "Slug", a?.slug)}
          <div>
            <label htmlFor="a-status" className={labelCls}>Status</label>
            <select id="a-status" name="status" defaultValue={a?.status ?? "DRAFT"} className={inputCls}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select>
          </div>
          {input("titleEn", "Title (EN)", a?.titleEn)}
          {input("titleBn", "Title (BN)", a?.titleBn, "bn")}
          {area("excerptEn", "Excerpt (EN)", a?.excerptEn, 2)}
          {area("excerptBn", "Excerpt (BN)", a?.excerptBn, 2, "bn")}
          {area("bodyEn", "Body (EN)", a?.bodyEn, 16)}
          {area("bodyBn", "Body (BN)", a?.bodyBn, 16, "bn")}
          <div><label htmlFor="a-cover" className={labelCls}>Cover image {a?.coverImage ? "(replace)" : ""}</label><input id="a-cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" /></div>
          <div />
          {input("coverAltEn", "Cover alt (EN)", a?.coverAltEn)}
          {input("coverAltBn", "Cover alt (BN)", a?.coverAltBn, "bn")}
          {input("seoTitle", "SEO title (optional)", a?.seoTitle)}
          {input("seoDesc", "SEO description (optional)", a?.seoDesc)}
        </ActionForm>
      </Card>
    </>
  );
}
