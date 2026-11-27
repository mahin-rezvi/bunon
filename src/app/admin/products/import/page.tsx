import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { SourceProductImporter } from "@/components/admin/SourceProductImporter";
import { requireStaffPage } from "@/server/auth/session";

export default async function ImportProductPage() {
  await requireStaffPage();
  return (
    <>
      <PageHeader title="Import a supplier product">
        <Link href="/admin/products" className="btn-secondary min-h-10 px-4">Back to products</Link>
      </PageHeader>
      <p className="mb-5 max-w-3xl text-sm text-ink-soft">Fetch a product name and description from a supported Bangladesh supplier page. The result starts as a draft; confirm the supplier details, set your own price and stock, complete the Bangla copy, and add approved photography before publishing.</p>
      <SourceProductImporter />
    </>
  );
}
