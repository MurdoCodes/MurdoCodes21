"use client";

import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Reorder, useDragControls } from "framer-motion";
import clsx from "clsx";
import Lightbox, { type LightboxItem } from "@/components/Lightbox";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import {
  CERTIFICATE_BUCKET,
  CERTIFICATE_MAX_BYTES,
  CERTIFICATE_TYPES,
  formatIssued,
  groupCertificates,
  titleFromFileName,
  type Certificate,
} from "@/lib/certificate-shared";
import { parseCertificateText, programListsCourse, type ParsedCertificate } from "@/lib/certificate-parse";
import {
  createCertificate,
  deleteCertificate,
  reorderCertificates,
  replaceCertificateImage,
  updateCertificate,
  type CertificateInput,
} from "@/app/admin/certificate-actions";
import GripIcon from "./GripIcon";

type Upload = { id: string; name: string; status: "reading" | "uploading" | "done" | "skipped" | "error"; message?: string };

const ACCEPT = [...CERTIFICATE_TYPES, "application/pdf"].join(",");

// ---------------------------------------------------------------------------
// Upload helpers

async function prepareFile(file: File): Promise<{ image: File; parsed: ParsedCertificate; text: string }> {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const { pdfText, pdfToImage } = await import("@/lib/pdf-to-image");
    const [text, image] = await Promise.all([pdfText(file), pdfToImage(file)]);
    return { image, parsed: parseCertificateText(text), text };
  }
  if (!CERTIFICATE_TYPES.includes(file.type)) {
    throw new Error("Use a PDF, PNG, JPG, WebP or AVIF file.");
  }
  return { image: file, parsed: {}, text: "" };
}

async function uploadImage(image: File): Promise<string> {
  if (image.size > CERTIFICATE_MAX_BYTES) throw new Error("Image is larger than 5 MB.");
  const ext = (image.name.split(".").pop() || "png").toLowerCase();
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
  const supabase = createBrowserSupabase();
  const { error } = await supabase.storage
    .from(CERTIFICATE_BUCKET)
    .upload(path, image, { contentType: image.type, upsert: false, cacheControl: "31536000" });
  if (error) {
    if (/bucket not found/i.test(error.message)) {
      throw new Error("The certificates bucket is missing. Run supabase/certificates.sql.");
    }
    if (/row-level security|unauthorized|403/i.test(error.message)) {
      throw new Error("Storage refused the upload. Run supabase/certificates.sql and check admin_allowlist.");
    }
    throw new Error(error.message);
  }
  return path;
}

// ---------------------------------------------------------------------------

export default function CertificateManager({ initial }: { initial: Certificate[] }) {
  const router = useRouter();
  const [certs, setCerts] = useState<Certificate[]>(initial);
  const [savedOrder, setSavedOrder] = useState<string[]>(initial.map((c) => c.id));
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [uploadGroup, setUploadGroup] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [orderPending, startOrder] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => groupCertificates(certs), [certs]);
  const groupNames = useMemo(
    () => [...new Set(certs.map((c) => c.group.trim()).filter(Boolean))],
    [certs],
  );
  // Lightbox walks the certificates in display order.
  const ordered = useMemo(
    () => groups.flatMap((g) => (g.program ? [g.program, ...g.courses] : g.courses)),
    [groups],
  );
  const lightboxItems: LightboxItem[] = ordered.map((c) => ({
    src: c.imageUrl,
    title: c.title,
    caption: [c.issuer, formatIssued(c.issuedOn), c.group].filter(Boolean).join(" · "),
    href: c.credentialUrl || undefined,
  }));
  const orderChanged = ordered.some((c, i) => c.id !== savedOrder[i]) || ordered.length !== savedOrder.length;

  const openLightbox = useCallback(
    (id: string) => setLightbox(ordered.findIndex((c) => c.id === id)),
    [ordered],
  );

  // -- uploads --------------------------------------------------------------

  async function handleFiles(fileList: FileList | File[]) {
    const files = [...fileList];
    if (!files.length) return;
    setError("");

    const batch: Upload[] = files.map((file) => ({ id: crypto.randomUUID(), name: file.name, status: "reading" }));
    setUploads((current) => [...batch, ...current].slice(0, 30));
    const patch = (id: string, next: Partial<Upload>) =>
      setUploads((current) => current.map((u) => (u.id === id ? { ...u, ...next } : u)));

    // Read everything first so courses can be grouped under a program
    // certificate uploaded in the same batch.
    const prepared = await Promise.all(
      files.map(async (file, i) => {
        try {
          return { file, upload: batch[i], ...(await prepareFile(file)) };
        } catch (err) {
          patch(batch[i].id, { status: "error", message: err instanceof Error ? err.message : "Could not read file." });
          return null;
        }
      }),
    );
    const ready = prepared.filter(Boolean) as NonNullable<(typeof prepared)[number]>[];
    const programs = ready.filter((p) => p.parsed.isProgram && p.parsed.programGroup);

    const seenUrls = new Set(certs.map((c) => c.credentialUrl).filter(Boolean));
    let nextOrder = certs.reduce((max, c) => Math.max(max, c.sortOrder + 1), 0);

    // Programs first so each group is headed by its program certificate.
    ready.sort((a, b) => Number(Boolean(b.parsed.isProgram)) - Number(Boolean(a.parsed.isProgram)));

    for (const item of ready) {
      const { parsed, upload } = item;
      if (parsed.credentialUrl && seenUrls.has(parsed.credentialUrl)) {
        patch(upload.id, { status: "skipped", message: "Already added (same verify link)." });
        continue;
      }

      const title = parsed.title || titleFromFileName(item.file.name);
      const group =
        uploadGroup.trim() ||
        parsed.programGroup ||
        programs.find((p) => p !== item && programListsCourse(p.text, title))?.parsed.programGroup ||
        "";

      try {
        patch(upload.id, { status: "uploading" });
        const imagePath = await uploadImage(item.image);
        const result = await createCertificate({
          title,
          issuer: parsed.issuer ?? "",
          issuedOn: parsed.issuedOn ?? "",
          credentialUrl: parsed.credentialUrl ?? "",
          group,
          isProgram: Boolean(parsed.isProgram),
          imagePath,
          sortOrder: nextOrder++,
        });
        if (result.error || !result.certificate) throw new Error(result.error ?? "Could not save.");
        const created = result.certificate;
        if (created.credentialUrl) seenUrls.add(created.credentialUrl);
        setCerts((current) => [...current, created]);
        setSavedOrder((current) => [...current, created.id]);
        patch(upload.id, { status: "done", message: group ? `→ ${group}` : undefined });
      } catch (err) {
        patch(upload.id, { status: "error", message: err instanceof Error ? err.message : "Upload failed." });
      }
    }
    router.refresh();
  }

  // -- edits ----------------------------------------------------------------

  function replaceInList(next: Certificate) {
    setCerts((current) => current.map((c) => (c.id === next.id ? next : c)));
  }

  async function remove(cert: Certificate) {
    if (!window.confirm(`Delete “${cert.title}”? This also deletes its image.`)) return;
    const result = await deleteCertificate(cert.id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setCerts((current) => current.filter((c) => c.id !== cert.id));
    setSavedOrder((current) => current.filter((id) => id !== cert.id));
    router.refresh();
  }

  function reorderGroup(groupName: string, courses: Certificate[]) {
    // Rebuild the full list in display order with this group's courses replaced.
    const next = groups.flatMap((g) => {
      const items = g.name === groupName ? courses : g.courses;
      return g.program ? [g.program, ...items] : items;
    });
    setCerts(next);
  }

  function moveGroup(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= groups.length) return;
    const reordered = [...groups];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setCerts(reordered.flatMap((g) => (g.program ? [g.program, ...g.courses] : g.courses)));
  }

  function saveOrder() {
    setError("");
    const ids = ordered.map((c) => c.id);
    startOrder(async () => {
      const result = await reorderCertificates(ids);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSavedOrder(ids);
      setCerts(ordered.map((c, i) => ({ ...c, sortOrder: i })));
      router.refresh();
    });
  }

  // -- render ---------------------------------------------------------------

  return (
    <div className="mt-10">
      {/* Upload */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          void handleFiles(event.dataTransfer.files);
        }}
        className={clsx(
          "rounded-md border border-dashed p-6 transition-colors",
          dragOver ? "border-ember bg-ember/5" : "border-line bg-card/40",
        )}
      >
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg">Add certificates</p>
            <p className="mt-1 text-sm text-muted">
              Drop PDFs or images here. PDFs are turned into images, and the title, date and verify link are filled in
              from the certificate.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="shrink-0 rounded-sm bg-ember px-5 py-2.5 text-sm font-semibold text-bg"
          >
            Choose files
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(event) => {
              if (event.target.files) void handleFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
        <label className="mt-5 flex flex-wrap items-center gap-3 text-sm">
          <span className="section-tag">Group</span>
          <input
            list="certificate-groups"
            value={uploadGroup}
            onChange={(event) => setUploadGroup(event.target.value)}
            placeholder="Automatic (from the program certificate)"
            className="min-w-[18rem] flex-1 rounded-sm border border-line bg-card px-3 py-2 text-sm outline-none focus:border-ember"
          />
        </label>

        {uploads.length > 0 && (
          <ul className="mt-5 space-y-1.5">
            {uploads.map((u) => (
              <li key={u.id} className="flex items-center gap-3 font-mono text-[11px]">
                <StatusDot status={u.status} />
                <span className="truncate text-text">{u.name}</span>
                <span className={clsx("truncate", u.status === "error" ? "text-ember" : "text-muted")}>
                  {u.status === "reading"
                    ? "reading…"
                    : u.status === "uploading"
                      ? "uploading…"
                      : u.message ?? (u.status === "done" ? "added" : "")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <datalist id="certificate-groups">
        {groupNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {/* Toolbar */}
      <div className="mt-8 flex min-h-[38px] flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-muted">
          {certs.length} certificates in {groups.length} {groups.length === 1 ? "group" : "groups"} · drag to reorder
          courses
        </p>
        {orderChanged && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const byId = new Map(certs.map((c) => [c.id, c]));
                setCerts(savedOrder.map((id) => byId.get(id)!).filter(Boolean));
              }}
              className="font-mono text-xs text-muted hover:text-text"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={saveOrder}
              disabled={orderPending}
              className="rounded-sm bg-ember px-4 py-2 text-sm font-semibold text-bg disabled:opacity-60"
            >
              {orderPending ? "Saving…" : "Save order"}
            </button>
          </div>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-ember">{error}</p>}

      {/* Groups */}
      <div className="mt-4 space-y-10">
        {groups.map((group, groupIndex) => (
          <section key={group.name}>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
              <h2 className="font-display text-xl">
                {group.name}
                <span className="ml-3 font-mono text-[11px] text-muted">
                  {group.courses.length + (group.program ? 1 : 0)}
                </span>
              </h2>
              {groups.length > 1 && (
                <div className="flex items-center gap-1">
                  <SmallButton label="Move group up" disabled={groupIndex === 0} onClick={() => moveGroup(groupIndex, -1)}>
                    ↑
                  </SmallButton>
                  <SmallButton
                    label="Move group down"
                    disabled={groupIndex === groups.length - 1}
                    onClick={() => moveGroup(groupIndex, 1)}
                  >
                    ↓
                  </SmallButton>
                </div>
              )}
            </div>

            {group.program && (
              <div className="mt-3">
                <CertificateRow
                  cert={group.program}
                  editing={editing === group.program.id}
                  onEdit={(open) => setEditing(open ? group.program!.id : null)}
                  onView={() => openLightbox(group.program!.id)}
                  onSaved={replaceInList}
                  onDelete={() => remove(group.program!)}
                  pinned
                />
              </div>
            )}

            <Reorder.Group
              axis="y"
              values={group.courses}
              onReorder={(courses) => reorderGroup(group.name, courses)}
              className="mt-2 space-y-2"
            >
              {group.courses.map((cert) => (
                <DraggableRow
                  key={cert.id}
                  cert={cert}
                  editing={editing === cert.id}
                  onEdit={(open) => setEditing(open ? cert.id : null)}
                  onView={() => openLightbox(cert.id)}
                  onSaved={replaceInList}
                  onDelete={() => remove(cert)}
                />
              ))}
            </Reorder.Group>
          </section>
        ))}
      </div>

      <Lightbox items={lightboxItems} index={lightbox} onClose={() => setLightbox(null)} onIndex={setLightbox} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rows

type RowProps = {
  cert: Certificate;
  editing: boolean;
  onEdit: (open: boolean) => void;
  onView: () => void;
  onSaved: (cert: Certificate) => void;
  onDelete: () => void;
};

function DraggableRow(props: RowProps) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={props.cert} dragListener={false} dragControls={controls} className="relative">
      <CertificateRow
        {...props}
        handle={
          <button
            type="button"
            aria-label={`Drag ${props.cert.title}`}
            onPointerDown={(event) => {
              event.preventDefault();
              controls.start(event);
            }}
            className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center text-muted hover:text-text active:cursor-grabbing"
          >
            <GripIcon />
          </button>
        }
      />
    </Reorder.Item>
  );
}

function CertificateRow({
  cert,
  editing,
  onEdit,
  onView,
  onSaved,
  onDelete,
  handle,
  pinned,
}: RowProps & { handle?: React.ReactNode; pinned?: boolean }) {
  return (
    <div
      className={clsx(
        "rounded-md border bg-card transition-colors",
        editing ? "border-ember/50" : "border-line hover:border-muted/40",
      )}
    >
      <div className="flex items-center gap-3 p-2.5">
        {handle ?? <span className="w-6 shrink-0" aria-hidden />}
        <button
          type="button"
          onClick={onView}
          className="h-[58px] w-[76px] shrink-0 overflow-hidden rounded-sm border border-line bg-white"
          aria-label={`View ${cert.title}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cert.imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <span className="truncate font-medium">{cert.title}</span>
            {pinned && (
              <span className="shrink-0 rounded-sm bg-ember/15 px-1.5 py-0.5 font-mono text-[10px] text-ember">
                program
              </span>
            )}
          </p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
            {[cert.issuer, formatIssued(cert.issuedOn)].filter(Boolean).join(" · ") || "No issuer or date"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4 pr-1.5">
          {cert.credentialUrl && (
            <a
              href={cert.credentialUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden font-mono text-xs text-muted hover:text-text sm:inline"
            >
              Verify ↗
            </a>
          )}
          <button type="button" onClick={() => onEdit(!editing)} className="font-mono text-xs text-ember hover:underline">
            {editing ? "Close" : "Edit"}
          </button>
          <button type="button" onClick={onDelete} className="font-mono text-xs text-muted hover:text-ember">
            Delete
          </button>
        </div>
      </div>
      {editing && <EditForm cert={cert} onSaved={onSaved} onDone={() => onEdit(false)} />}
    </div>
  );
}

function EditForm({ cert, onSaved, onDone }: { cert: Certificate; onSaved: (c: Certificate) => void; onDone: () => void }) {
  const [draft, setDraft] = useState<CertificateInput>({
    title: cert.title,
    issuer: cert.issuer,
    issuedOn: cert.issuedOn,
    credentialUrl: cert.credentialUrl,
    group: cert.group,
    isProgram: cert.isProgram,
  });
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "replacing" | "error"; message?: string }>({
    kind: "idle",
  });
  const replaceInput = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const set = <K extends keyof CertificateInput>(key: K, value: CertificateInput[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  async function save() {
    setStatus({ kind: "saving" });
    const result = await updateCertificate(cert.id, draft);
    if (result.error || !result.certificate) {
      setStatus({ kind: "error", message: result.error });
      return;
    }
    onSaved(result.certificate);
    setStatus({ kind: "idle" });
    onDone();
    router.refresh();
  }

  async function replace(file: File) {
    setStatus({ kind: "replacing" });
    try {
      const { image } = await prepareFile(file);
      const path = await uploadImage(image);
      const result = await replaceCertificateImage(cert.id, path);
      if (result.error || !result.certificate) throw new Error(result.error ?? "Could not replace the image.");
      onSaved(result.certificate);
      setStatus({ kind: "idle" });
      router.refresh();
    } catch (err) {
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "Could not replace the image." });
    }
  }

  return (
    <div
      className="border-t border-line p-4"
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          void save();
        }
        if (event.key === "Escape") onDone();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" value={draft.title} onChange={(v) => set("title", v)} className="sm:col-span-2" autoFocus />
        <Field label="Issuer" value={draft.issuer} onChange={(v) => set("issuer", v)} placeholder="Google · Coursera" />
        <Field label="Issued on" type="date" value={draft.issuedOn} onChange={(v) => set("issuedOn", v)} />
        <Field
          label="Verify link"
          value={draft.credentialUrl}
          onChange={(v) => set("credentialUrl", v)}
          placeholder="https://coursera.org/verify/…"
          className="sm:col-span-2"
          mono
        />
        <Field label="Group" value={draft.group} onChange={(v) => set("group", v)} list="certificate-groups" />
        <label className="flex items-center gap-2.5 self-end pb-2.5 text-sm">
          <input
            type="checkbox"
            checked={draft.isProgram}
            onChange={(event) => set("isProgram", event.target.checked)}
            className="h-4 w-4 accent-[#FF6B35]"
          />
          Program certificate (shown first in its group)
        </label>
      </div>

      {status.kind === "error" && <p className="mt-4 text-sm text-ember">{status.message}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => void save()}
          disabled={status.kind === "saving" || status.kind === "replacing"}
          className="rounded-sm bg-ember px-5 py-2 text-sm font-semibold text-bg disabled:opacity-60"
        >
          {status.kind === "saving" ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onDone} className="font-mono text-xs text-muted hover:text-text">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => replaceInput.current?.click()}
          disabled={status.kind === "replacing"}
          className="ml-auto font-mono text-xs text-muted hover:text-text disabled:opacity-60"
        >
          {status.kind === "replacing" ? "Replacing image…" : "Replace image"}
        </button>
        <input
          ref={replaceInput}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void replace(file);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  list,
  className,
  mono,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  list?: string;
  className?: string;
  mono?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <label className={clsx("block", className)}>
      <span className="section-tag">{label}</span>
      <input
        type={type}
        value={value}
        list={list}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={clsx(
          "mt-2 w-full rounded-sm border border-line bg-bg px-3 py-2 outline-none placeholder:text-muted/50 focus:border-ember [color-scheme:dark]",
          mono ? "font-mono text-[13px]" : "text-sm",
        )}
      />
    </label>
  );
}

function SmallButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="h-7 w-7 rounded-sm text-sm text-muted hover:bg-card hover:text-text disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function StatusDot({ status }: { status: Upload["status"] }) {
  return (
    <span
      className={clsx(
        "h-1.5 w-1.5 shrink-0 rounded-full",
        status === "done" && "bg-emerald-400",
        status === "error" && "bg-ember",
        status === "skipped" && "bg-muted",
        (status === "reading" || status === "uploading") && "animate-pulse bg-glacier",
      )}
    />
  );
}
