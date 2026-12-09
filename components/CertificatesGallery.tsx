"use client";

import { useId, useMemo, useState } from "react";
import Image from "next/image";
import clsx from "clsx";
import Reveal from "./Reveal";
import Lightbox, { type LightboxItem } from "./Lightbox";
import { formatIssued, groupCertificates, type Certificate } from "@/lib/certificate-shared";

/**
 * Compact credentials: one card per program (thumbnail, title, date, one
 * verify link) with its courses folded away. Ungrouped certificates get the
 * same card treatment, one each. Every image opens in the lightbox.
 */
export default function CertificatesGallery({ certificates }: { certificates: Certificate[] }) {
  const groups = useMemo(() => groupCertificates(certificates), [certificates]);
  const ordered = useMemo(
    () => groups.flatMap((g) => (g.program ? [g.program, ...g.courses] : g.courses)),
    [groups],
  );
  const items: LightboxItem[] = ordered.map((c) => ({
    src: c.imageUrl,
    title: c.title,
    caption: [c.issuer, formatIssued(c.issuedOn)].filter(Boolean).join(" · "),
    href: c.credentialUrl || undefined,
  }));
  const [open, setOpen] = useState<number | null>(null);
  const view = (cert: Certificate) => setOpen(ordered.findIndex((c) => c.id === cert.id));

  // Programs head their own card; certificates without a program are cards on their own.
  const cards = groups.flatMap((group) =>
    group.program
      ? [{ key: group.name, lead: group.program, courses: group.courses }]
      : group.courses.map((cert) => ({ key: cert.id, lead: cert, courses: [] as Certificate[] })),
  );

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        {cards.map((card, i) => (
          <Reveal key={card.key} delay={i * 80}>
            <CredentialCard lead={card.lead} courses={card.courses} onView={view} />
          </Reveal>
        ))}
      </div>
      <Lightbox items={items} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </>
  );
}

function CredentialCard({
  lead,
  courses,
  onView,
}: {
  lead: Certificate;
  courses: Certificate[];
  onView: (cert: Certificate) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const meta = [lead.issuer, formatIssued(lead.issuedOn)].filter(Boolean).join(" · ");

  return (
    <article className="bg-card border border-line rounded-md">
      <div className="flex gap-5 p-5">
        <button
          type="button"
          onClick={() => onView(lead)}
          className="group relative h-[86px] w-[112px] shrink-0 overflow-hidden rounded-sm border border-line bg-white"
          aria-label={`View ${lead.title} certificate`}
        >
          <Image
            src={lead.imageUrl}
            alt=""
            fill
            sizes="112px"
            className="object-cover object-left-top transition-transform duration-300 group-hover:scale-105"
          />
        </button>

        <div className="min-w-0 flex-1">
          {meta && <p className="section-tag text-[10.5px]">{meta.toUpperCase()}</p>}
          <h3 className="font-display text-lg font-medium leading-snug mt-1.5">{lead.title}</h3>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-mono text-[11px]">
            {lead.credentialUrl && (
              <a href={lead.credentialUrl} target="_blank" rel="noreferrer" className="text-ember hover:underline">
                Verify ↗
              </a>
            )}
            <button type="button" onClick={() => onView(lead)} className="text-muted hover:text-text">
              View certificate
            </button>
          </div>
        </div>
      </div>

      {courses.length > 0 && (
        <div className="border-t border-line">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={listId}
            className="flex w-full items-center justify-between px-5 py-3 font-mono text-[11px] text-muted hover:text-text"
          >
            <span>
              {courses.length} {courses.length === 1 ? "course" : "courses"} included
            </span>
            <span className={clsx("transition-transform", expanded && "rotate-180")} aria-hidden>
              ▾
            </span>
          </button>
          {expanded && (
            <ul id={listId} className="px-5 pb-4 space-y-0.5">
              {courses.map((course) => (
                <li key={course.id} className="flex items-center gap-3 py-1.5 text-sm">
                  <button
                    type="button"
                    onClick={() => onView(course)}
                    className="min-w-0 flex-1 truncate text-left text-glacier/85 hover:text-text"
                    title="View certificate"
                  >
                    {course.title}
                  </button>
                  {course.credentialUrl && (
                    <a
                      href={course.credentialUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Verify ${course.title}`}
                      className="shrink-0 font-mono text-[11px] text-muted hover:text-ember"
                    >
                      Verify ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
