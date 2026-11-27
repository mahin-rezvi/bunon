"use server";

import { z } from "zod";
import { requireStaff } from "@/server/auth/session";
import { fetchSourceProduct, type SourceProductPreview } from "@/server/catalog/source-import";

export type SourceImportResult = { ok: boolean; message?: string; preview?: SourceProductPreview } | null;

export async function previewSourceProductAction(_prev: SourceImportResult, form: FormData): Promise<SourceImportResult> {
  await requireStaff();
  const parsed = z.string().trim().url().max(2048).safeParse(form.get("sourceUrl"));
  if (!parsed.success) return { ok: false, message: "Enter a valid product page URL." };
  try {
    return { ok: true, preview: await fetchSourceProduct(parsed.data) };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Could not read that product page." };
  }
}
