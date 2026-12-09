"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { CERTIFICATE_BUCKET, isSiteImage, type Certificate } from "@/lib/certificate-shared";
import { getBuiltInCertificates } from "@/data/certificates";
import { mapCertificateRow, type CertificateRow } from "@/lib/certificates";

export type CertificateInput = {
  title: string;
  issuer: string;
  issuedOn: string;
  credentialUrl: string;
  group: string;
  isProgram: boolean;
};

type Result = { error?: string; certificate?: Certificate };

async function requireAdmin() {
  const session = await getAdminUser();
  if (!session.supabase || !session.user) {
    return { supabase: null, error: "Sign in with the admin email to edit certificates." } as const;
  }
  return { supabase: session.supabase, error: undefined } as const;
}

function friendlyError(error: { code?: string; message: string }): string {
  if (error.code === "42501" || /row-level security/i.test(error.message)) {
    return "Supabase refused the write. Run supabase/certificates.sql and check that your email is in admin_allowlist.";
  }
  if (/relation .*certificates.* does not exist|schema cache/i.test(error.message)) {
    return "The certificates table is missing. Run supabase/certificates.sql in the Supabase SQL editor.";
  }
  return error.message;
}

function validate(input: CertificateInput): { error?: string; row?: Record<string, unknown> } {
  const title = input.title.trim();
  if (!title) return { error: "Title is required." };
  const credentialUrl = input.credentialUrl.trim();
  if (credentialUrl && !/^https?:\/\//i.test(credentialUrl)) {
    return { error: "Credential URL must start with http:// or https://" };
  }
  const issuedOn = input.issuedOn.trim();
  if (issuedOn && !/^\d{4}-\d{2}-\d{2}$/.test(issuedOn)) return { error: "Date must be YYYY-MM-DD." };
  return {
    row: {
      title,
      issuer: input.issuer.trim(),
      issued_on: issuedOn || null,
      credential_url: credentialUrl || null,
      group_name: input.group.trim(),
      is_program: input.isProgram,
    },
  };
}

function revalidateCertificates() {
  revalidatePath("/");
  revalidatePath("/admin/certificates");
}

/** Called after the browser has uploaded the image to the bucket. */
export async function createCertificate(input: CertificateInput & { imagePath: string; sortOrder: number }): Promise<Result> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const checked = validate(input);
  if (checked.error) return { error: checked.error };

  const { data, error } = await supabase
    .from("certificates")
    .insert({ ...checked.row, image_path: input.imagePath, sort_order: input.sortOrder })
    .select("*")
    .single();
  if (error) {
    // Don't leave an orphaned file behind.
    await supabase.storage.from(CERTIFICATE_BUCKET).remove([input.imagePath]);
    return { error: friendlyError(error) };
  }

  revalidateCertificates();
  return { certificate: mapCertificateRow(data as CertificateRow) };
}

export async function updateCertificate(id: string, input: CertificateInput): Promise<Result> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const checked = validate(input);
  if (checked.error) return { error: checked.error };

  const { data, error } = await supabase.from("certificates").update(checked.row!).eq("id", id).select("*").single();
  if (error) return { error: friendlyError(error) };

  revalidateCertificates();
  return { certificate: mapCertificateRow(data as CertificateRow) };
}

/** Point a certificate at a newly uploaded image and remove the old file. */
export async function replaceCertificateImage(id: string, imagePath: string): Promise<Result> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: current } = await supabase.from("certificates").select("image_path").eq("id", id).single();
  const { data, error } = await supabase
    .from("certificates")
    .update({ image_path: imagePath })
    .eq("id", id)
    .select("*")
    .single();
  if (error) {
    await supabase.storage.from(CERTIFICATE_BUCKET).remove([imagePath]);
    return { error: friendlyError(error) };
  }
  if (current?.image_path && current.image_path !== imagePath && !isSiteImage(current.image_path)) {
    await supabase.storage.from(CERTIFICATE_BUCKET).remove([current.image_path]);
  }

  revalidateCertificates();
  return { certificate: mapCertificateRow(data as CertificateRow) };
}

export async function deleteCertificate(id: string): Promise<{ error?: string }> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: current } = await supabase.from("certificates").select("image_path").eq("id", id).single();
  const { error } = await supabase.from("certificates").delete().eq("id", id);
  if (error) return { error: friendlyError(error) };
  if (current?.image_path && !isSiteImage(current.image_path)) {
    await supabase.storage.from(CERTIFICATE_BUCKET).remove([current.image_path]);
  }

  revalidateCertificates();
  return {};
}

export async function reorderCertificates(ids: string[]): Promise<{ error?: string }> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const results = await Promise.all(
    ids.map((id, index) => supabase.from("certificates").update({ sort_order: index }).eq("id", id)),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) return { error: friendlyError(failed.error) };

  revalidateCertificates();
  return {};
}

/** Copy the built-in certificates (data/certificates.ts) into Supabase, skipping titles already there. */
export async function seedBuiltInCertificates(): Promise<{ error?: string; added?: number }> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: existing, error: readError } = await supabase.from("certificates").select("title, group_name, sort_order");
  if (readError) return { error: friendlyError(readError) };

  const key = (title: string, group: string) => `${group.trim().toLowerCase()}|${title.trim().toLowerCase()}`;
  const have = new Set((existing ?? []).map((row) => key(row.title, row.group_name ?? "")));
  const start = (existing ?? []).reduce((max, row) => Math.max(max, (row.sort_order ?? 0) + 1), 0);

  const rows = getBuiltInCertificates()
    .filter((cert) => !have.has(key(cert.title, cert.group)))
    .map((cert, index) => ({
      title: cert.title,
      issuer: cert.issuer,
      issued_on: cert.issuedOn || null,
      credential_url: cert.credentialUrl || null,
      group_name: cert.group,
      is_program: cert.isProgram,
      image_path: cert.imagePath,
      sort_order: start + index,
    }));
  if (!rows.length) return { added: 0 };

  const { error } = await supabase.from("certificates").insert(rows);
  if (error) return { error: friendlyError(error) };

  revalidateCertificates();
  return { added: rows.length };
}
