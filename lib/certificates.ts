import { createAnonClient } from "@/lib/supabase/anon";
import { certificateImageUrl, type Certificate } from "@/lib/certificate-shared";
import { getBuiltInCertificates } from "@/data/certificates";

export type CertificateRow = {
  id: string;
  title: string;
  issuer: string | null;
  issued_on: string | null;
  credential_url: string | null;
  group_name: string | null;
  is_program: boolean | null;
  image_path: string;
  sort_order: number | null;
  updated_at?: string | null;
};

export function mapCertificateRow(row: CertificateRow): Certificate {
  return {
    id: row.id,
    title: row.title,
    issuer: row.issuer ?? "",
    issuedOn: row.issued_on ?? "",
    credentialUrl: row.credential_url ?? "",
    group: row.group_name ?? "",
    isProgram: Boolean(row.is_program),
    imagePath: row.image_path,
    imageUrl: certificateImageUrl(row.image_path, row.updated_at ?? undefined),
    sortOrder: row.sort_order ?? 0,
  };
}

/** Certificates in display order. Empty when Supabase is unset, paused or the table is missing. */
export async function getCertificates(
  options: { fresh?: boolean } = {},
): Promise<{ certificates: Certificate[]; error: string }> {
  const supabase = createAnonClient(options);
  if (!supabase) return { certificates: [], error: "Supabase is not configured." };
  try {
    const { data, error } = await supabase
      .from("certificates")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) return { certificates: [], error: error.message };
    return { certificates: (data as CertificateRow[]).map(mapCertificateRow), error: "" };
  } catch (err) {
    return { certificates: [], error: err instanceof Error ? err.message : "Could not load certificates." };
  }
}

/** For the public site: Supabase rows, or the built-in list when there are none. */
export async function getPublicCertificates(): Promise<Certificate[]> {
  const { certificates } = await getCertificates();
  return certificates.length ? certificates : getBuiltInCertificates();
}
