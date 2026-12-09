// Safe to import from client components.

export const CERTIFICATE_BUCKET = "certificates";
export const CERTIFICATE_MAX_BYTES = 5 * 1024 * 1024;
export const CERTIFICATE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif"];

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  /** ISO date, YYYY-MM-DD */
  issuedOn: string;
  credentialUrl: string;
  /** Certificates with the same group name are shown together. */
  group: string;
  /** The program or specialization certificate that heads its group. */
  isProgram: boolean;
  imagePath: string;
  imageUrl: string;
  sortOrder: number;
};

/** Images bundled with the site (public/certificates) rather than uploaded to Storage. */
export function isSiteImage(path: string): boolean {
  return path.startsWith("/");
}

export function certificateImageUrl(path: string, version?: string): string {
  if (isSiteImage(path)) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base || !path) return "";
  const url = `${base}/storage/v1/object/public/${CERTIFICATE_BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
  return version ? `${url}?v=${encodeURIComponent(version)}` : url;
}

/** "Mar 2024" from "2024-03-15"; empty for no date. */
export function formatIssued(isoDate: string): string {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

/** A readable default title from an uploaded file name. */
export function titleFromFileName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "Untitled certificate";
}

export type CertificateGroup = {
  name: string;
  program?: Certificate;
  courses: Certificate[];
};

/**
 * Group certificates for display, keeping the given order. A group is headed
 * by its program certificate when it has one. Ungrouped certificates are
 * collected under "Other certificates".
 */
export function groupCertificates(certificates: Certificate[]): CertificateGroup[] {
  const groups = new Map<string, CertificateGroup>();
  for (const cert of certificates) {
    const name = cert.group.trim() || "Other certificates";
    const group = groups.get(name) ?? { name, courses: [] };
    if (cert.isProgram && !group.program) group.program = cert;
    else group.courses.push(cert);
    groups.set(name, group);
  }
  const list = [...groups.values()];
  const other = list.findIndex((g) => g.name === "Other certificates");
  if (other > -1) list.push(...list.splice(other, 1));
  return list;
}
