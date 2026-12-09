import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import CertificateManager from "@/components/admin/CertificateManager";
import CertificateSeedButton from "@/components/admin/CertificateSeedButton";
import { getCertificates } from "@/lib/certificates";
import { getBuiltInCertificates } from "@/data/certificates";

export default async function CertificatesAdminPage() {
  const { certificates, error } = await getCertificates({ fresh: true });
  const missingTable = /certificates|relation|schema cache|does not exist/i.test(error);
  const builtInCount = getBuiltInCertificates().length;

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <AdminHeader active="certificates" title="Certificates" />

      {missingTable ? (
        <div className="mt-8 rounded-sm border border-ember/40 px-4 py-4 text-sm leading-relaxed">
          <p className="mb-2 text-ember">The certificates table and storage bucket are not set up yet.</p>
          <p className="text-muted">
            In the Supabase SQL editor, run <span className="text-text">supabase/certificates.sql</span>, then reload
            this page. Until then the site shows the built-in certificates from{" "}
            <span className="text-text">data/certificates.ts</span>.
          </p>
        </div>
      ) : error ? (
        <p className="mt-8 text-sm text-ember">{error}</p>
      ) : null}

      {!missingTable && !error && (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            {certificates.length === 0 && <CertificateSeedButton count={builtInCount} />}
            <Link href="/#certificates" className="font-mono text-xs text-muted hover:text-text">
              View on site
            </Link>
          </div>
          {certificates.length === 0 && (
            <p className="mt-4 text-sm text-muted">
              No certificates in Supabase yet, so the site is showing the {builtInCount} built-in ones. Load them here to
              edit them, or upload new ones below.
            </p>
          )}
          <CertificateManager key={certificates.length ? "loaded" : "empty"} initial={certificates} />
        </>
      )}
    </main>
  );
}
