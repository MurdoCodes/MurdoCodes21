import Reveal from "./Reveal";
import CertificatesGallery from "./CertificatesGallery";
import { getPublicCertificates } from "@/lib/certificates";

export default async function Certificates() {
  const certificates = await getPublicCertificates();
  if (!certificates.length) return null;

  return (
    <section id="certificates" className="relative z-5 px-6 md:px-16 py-20">
      <Reveal className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
        <h2 className="font-display text-3xl md:text-4xl font-medium max-w-lg">
          Credentials — each one verifiable.
        </h2>
        <div className="section-tag">{"// 04 — CERTIFICATES"}</div>
      </Reveal>
      <CertificatesGallery certificates={certificates} />
    </section>
  );
}
