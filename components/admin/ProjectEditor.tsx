"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { Project } from "@/data/projects";
import { saveProjectInput, type ProjectInput } from "@/app/admin/actions";
import { slugify } from "@/lib/text";
import ListEditor from "./ListEditor";
import { CardPreview, CaseStudyPreview } from "./ProjectPreview";

type Draft = ProjectInput & { liveUrl: string };

type Status =
  | { kind: "clean"; savedAt?: string }
  | { kind: "dirty" }
  | { kind: "saving" }
  | { kind: "error"; message: string };

const SUMMARY_TARGET = 220;

const SECTIONS = [
  { id: "basics", label: "Basics" },
  { id: "image", label: "Image" },
  { id: "story", label: "Story" },
  { id: "lists", label: "Lists" },
];

function toDraft(project: Project | undefined, sortOrder: number): Draft {
  return {
    id: project?.id,
    slug: project?.slug ?? "",
    name: project?.name ?? "",
    image: project?.image ?? "",
    imagePosition: project?.imagePosition ?? "50% 50%",
    summary: project?.summary ?? "",
    problem: project?.problem ?? "",
    role: project?.role ?? "",
    outcome: project?.outcome ?? "",
    stack: project?.stack ?? [],
    highlights: project?.highlights ?? [],
    features: project?.features ?? [],
    liveUrl: project?.liveUrl ?? "",
    sortOrder: project?.sortOrder ?? sortOrder,
  };
}

export default function ProjectEditor({
  project,
  allProjects,
  images,
  nextSortOrder = 0,
}: {
  project?: Project;
  allProjects: { id: string; name: string }[];
  images: string[];
  nextSortOrder?: number;
}) {
  const router = useRouter();
  const isNew = !project?.id;
  const [draft, setDraft] = useState<Draft>(() => toDraft(project, nextSortOrder));
  const [saved, setSaved] = useState<Draft>(draft);
  const [status, setStatus] = useState<Status>({ kind: "clean" });
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [tab, setTab] = useState<"page" | "card">("page");
  const [showPreview, setShowPreview] = useState(true);
  const [, startTransition] = useTransition();

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  useEffect(() => {
    if (dirty && status.kind === "clean") setStatus({ kind: "dirty" });
    if (!dirty && status.kind === "dirty") setStatus({ kind: "clean" });
  }, [dirty, status.kind]);

  // Warn before closing the tab or reloading with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = useCallback(<K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  }, []);

  const save = useCallback(async () => {
    if (status.kind === "saving") return;
    setStatus({ kind: "saving" });
    const result = await saveProjectInput(draft, saved.slug || undefined);
    if (result.error) {
      setStatus({ kind: "error", message: result.error });
      return;
    }
    const next = { ...draft, id: result.id, slug: result.slug ?? draft.slug };
    setDraft(next);
    setSaved(next);
    setSlugTouched(true);
    setStatus({ kind: "clean", savedAt: result.savedAt });
    if (isNew && result.id) {
      startTransition(() => router.replace(`/admin/projects/${result.id}`));
    } else {
      startTransition(() => router.refresh());
    }
  }, [draft, saved.slug, status.kind, isNew, router]);

  // ⌘S / Ctrl+S saves.
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [save]);

  function confirmLeave(): boolean {
    return !dirty || window.confirm("You have unsaved changes. Leave without saving?");
  }

  function switchProject(id: string) {
    if (!id || id === draft.id) return;
    if (!confirmLeave()) return;
    router.push(id === "new" ? "/admin/projects/new" : `/admin/projects/${id}`);
  }

  const previewProject: Project = { ...draft, liveUrl: draft.liveUrl || undefined };

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
          <Link
            href="/admin"
            onClick={(event) => {
              if (!confirmLeave()) event.preventDefault();
            }}
            className="font-mono text-xs text-ember hover:underline"
          >
            ← Projects
          </Link>

          <select
            aria-label="Switch project"
            value={draft.id ?? "new"}
            onChange={(event) => switchProject(event.target.value)}
            className="max-w-[16rem] truncate rounded-sm border border-line bg-card px-2.5 py-1.5 text-sm outline-none focus:border-ember"
          >
            {isNew && <option value="new">New project</option>}
            {allProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {!isNew && <option value="new">+ New project</option>}
          </select>

          <StatusLabel status={status} />

          <div className="ml-auto flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="hidden font-mono text-xs text-muted hover:text-text lg:inline"
            >
              {showPreview ? "Hide preview" : "Show preview"}
            </button>
            {!isNew && saved.slug && (
              <a
                href={`/projects/${saved.slug}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-muted hover:text-text"
              >
                View live ↗
              </a>
            )}
            <button
              type="button"
              onClick={() => void save()}
              disabled={status.kind === "saving" || (!dirty && !isNew)}
              className="rounded-sm bg-ember px-5 py-2 text-sm font-semibold text-bg disabled:opacity-50"
              title="Save (⌘S)"
            >
              {status.kind === "saving" ? "Saving…" : isNew ? "Create project" : "Save"}
              <span className="ml-2 hidden font-mono text-[10px] font-normal opacity-70 sm:inline">⌘S</span>
            </button>
          </div>
        </div>
        {status.kind === "error" && (
          <div className="border-t border-ember/30 bg-ember/10 px-5 py-2 text-sm text-ember">{status.message}</div>
        )}
      </header>

      <div className={clsx("grid", showPreview && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]")}>
        {/* Form */}
        <div className={clsx("px-5 pb-24 pt-6", !showPreview && "mx-auto w-full max-w-3xl")}>
          <nav className="mb-8 flex gap-1 overflow-x-auto">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="rounded-sm px-3 py-1.5 font-mono text-xs text-muted hover:bg-card hover:text-text"
              >
                {section.label}
              </a>
            ))}
          </nav>

          <Section id="basics" title="Basics">
            <TextField
              label="Name"
              value={draft.name}
              onChange={(name) => {
                setDraft((d) => ({ ...d, name, slug: slugTouched ? d.slug : slugify(name) }));
              }}
              placeholder="Project name"
              large
            />
            <TextField
              label="Slug"
              prefix="/projects/"
              value={draft.slug}
              onChange={(slug) => {
                setSlugTouched(true);
                set("slug", slug);
              }}
              onBlur={() => set("slug", slugify(draft.slug))}
              hint={
                !isNew && saved.slug && draft.slug !== saved.slug
                  ? "Changing the slug changes the case study's URL. Links to the old URL will 404."
                  : undefined
              }
              mono
            />
            <TextField
              label="Live URL"
              value={draft.liveUrl}
              onChange={(liveUrl) => set("liveUrl", liveUrl)}
              placeholder="https://"
              mono
            />
            <TextArea
              label="Summary"
              value={draft.summary}
              onChange={(summary) => set("summary", summary)}
              hint="Shown on the home card and under the case study title."
              counter={{ target: SUMMARY_TARGET }}
              minRows={3}
            />
          </Section>

          <Section id="image" title="Image">
            <ImagePicker value={draft.image} images={images} onChange={(image) => set("image", image)} />
            {draft.image && (
              <FocusPicker
                src={draft.image}
                position={draft.imagePosition || "50% 50%"}
                onChange={(imagePosition) => set("imagePosition", imagePosition)}
              />
            )}
          </Section>

          <Section id="story" title="Story" note="Leave a blank line to start a new paragraph.">
            <TextArea label="The problem" value={draft.problem} onChange={(v) => set("problem", v)} minRows={4} />
            <TextArea label="My role" value={draft.role} onChange={(v) => set("role", v)} minRows={4} />
            <TextArea label="The outcome" value={draft.outcome} onChange={(v) => set("outcome", v)} minRows={3} />
          </Section>

          <Section
            id="lists"
            title="Lists"
            note="Enter adds an item · Backspace on an empty item removes it · Alt+↑/↓ moves · paste several lines to add many"
          >
            <ListEditor
              key={`stack-${draft.id ?? "new"}`}
              label="Stack"
              value={draft.stack}
              onChange={(stack) => set("stack", stack)}
              placeholder="Add a technology"
              badgeFirst={3}
              badgeLabel="on card"
            />
            <ListEditor
              key={`highlights-${draft.id ?? "new"}`}
              label="Highlights"
              value={draft.highlights}
              onChange={(highlights) => set("highlights", highlights)}
              placeholder="Add a highlight"
              badgeFirst={2}
              badgeLabel="on card"
            />
            <ListEditor
              key={`features-${draft.id ?? "new"}`}
              label="What it does"
              value={draft.features}
              onChange={(features) => set("features", features)}
              placeholder="Add a feature"
            />
          </Section>
        </div>

        {/* Preview */}
        {showPreview && (
          <aside className="hidden border-l border-line bg-bg-2 lg:block">
            <div className="sticky top-[57px] flex h-[calc(100vh-57px)] flex-col">
              <div className="flex items-center gap-1 border-b border-line px-4 py-2">
                {(
                  [
                    ["page", "Case study"],
                    ["card", "Home card"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTab(value)}
                    className={clsx(
                      "rounded-sm px-3 py-1.5 font-mono text-xs",
                      tab === value ? "bg-card text-text" : "text-muted hover:text-text",
                    )}
                  >
                    {label}
                  </button>
                ))}
                <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-muted">Live preview</span>
              </div>
              <div className="flex-1 overflow-y-auto">
                {tab === "page" ? (
                  <CaseStudyPreview project={previewProject} />
                ) : (
                  <CardPreview project={previewProject} />
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function StatusLabel({ status }: { status: Status }) {
  const text =
    status.kind === "dirty"
      ? "Unsaved changes"
      : status.kind === "saving"
        ? "Saving…"
        : status.kind === "error"
          ? "Not saved"
          : status.savedAt
            ? `Saved ${new Date(status.savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
            : "All changes saved";
  return (
    <span
      className={clsx(
        "flex items-center gap-1.5 font-mono text-[11px]",
        status.kind === "dirty" || status.kind === "error" ? "text-ember" : "text-muted",
      )}
    >
      <span
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          status.kind === "dirty" || status.kind === "error" ? "bg-ember" : "bg-muted/60",
        )}
      />
      {text}
    </span>
  );
}

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mb-12 scroll-mt-24">
      <h2 className="font-display text-xl font-medium">{title}</h2>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      <div className="mt-5 space-y-6">{children}</div>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  hint,
  prefix,
  mono,
  large,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  hint?: string;
  prefix?: string;
  mono?: boolean;
  large?: boolean;
}) {
  return (
    <label className="block">
      <span className="section-tag">{label}</span>
      <div className="mt-2 flex items-center rounded-sm border border-line bg-card focus-within:border-ember">
        {prefix && <span className="pl-3 font-mono text-xs text-muted">{prefix}</span>}
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          className={clsx(
            "w-full bg-transparent px-3 py-2.5 outline-none placeholder:text-muted/50",
            prefix && "pl-0.5",
            mono ? "font-mono text-[13px]" : "text-sm",
            large && "font-display text-lg",
          )}
        />
      </div>
      {hint && <span className="mt-1.5 block text-xs text-ember">{hint}</span>}
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  hint,
  counter,
  minRows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  counter?: { target: number };
  minRows?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the text instead of scrolling inside a small box.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);

  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const over = counter && value.length > counter.target;

  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-3">
        <span className="section-tag">{label}</span>
        <span className={clsx("font-mono text-[11px]", over ? "text-ember" : "text-muted")}>
          {counter ? `${value.length} / ${counter.target}` : `${words} words`}
        </span>
      </div>
      <textarea
        ref={ref}
        value={value}
        rows={minRows}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full resize-none overflow-hidden rounded-sm border border-line bg-card px-3 py-2.5 text-[15px] leading-relaxed outline-none focus:border-ember"
      />
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
      {over && <span className="mt-1 block text-xs text-ember">Longer than about {counter.target} characters may crowd the home card.</span>}
    </label>
  );
}

function ImagePicker({
  value,
  images,
  onChange,
}: {
  value: string;
  images: string[];
  onChange: (value: string) => void;
}) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [value]);

  return (
    <div>
      {images.length > 0 && (
        <>
          <span className="section-tag">Choose from public/projects</span>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {images.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => onChange(src)}
                title={src}
                className={clsx(
                  "group relative aspect-video overflow-hidden rounded-sm border bg-card",
                  value === src ? "border-ember ring-1 ring-ember" : "border-line hover:border-muted",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                <span className="absolute inset-x-0 bottom-0 truncate bg-bg/80 px-1.5 py-0.5 text-left font-mono text-[10px] text-muted">
                  {src.replace("/projects/", "")}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <label className="mt-5 block">
        <span className="section-tag">Image path</span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/projects/my-project.png"
          className="mt-2 w-full rounded-sm border border-line bg-card px-3 py-2.5 font-mono text-[13px] outline-none focus:border-ember"
        />
        <span className="mt-1.5 block text-xs text-muted">
          To add a new image, put the file in <span className="text-text">public/projects/</span> and reload this page.
        </span>
      </label>

      {value && broken && (
        <p className="mt-2 text-xs text-ember">No image found at {value}. Check the path.</p>
      )}
      {/* Hidden probe so a wrong path is flagged even when the preview is closed. */}
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="hidden" onError={() => setBroken(true)} onLoad={() => setBroken(false)} />
      )}
    </div>
  );
}

function parsePosition(position: string): [number, number] {
  const match = position.match(/^([\d.]+)% ([\d.]+)%$/);
  return match ? [Number(match[1]), Number(match[2])] : [50, 50];
}

/**
 * Click the image to choose the point that stays in view when it is cropped:
 * the home card is a wide strip, the case study page is 16:9.
 */
function FocusPicker({
  src,
  position,
  onChange,
}: {
  src: string;
  position: string;
  onChange: (position: string) => void;
}) {
  const [x, y] = parsePosition(position);

  function pick(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const py = Math.round(((event.clientY - rect.top) / rect.height) * 100);
    onChange(`${Math.min(100, Math.max(0, px))}% ${Math.min(100, Math.max(0, py))}%`);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="section-tag">Focus point</span>
        <span className="font-mono text-[11px] text-muted">{position}</span>
      </div>
      <p className="mt-1 text-xs text-muted">
        Click the part of the image that must stay visible when it is cropped. Arrow keys nudge it.
      </p>

      <div
        role="button"
        tabIndex={0}
        aria-label="Choose the image focus point"
        onPointerDown={pick}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 10 : 2;
          const moves: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
          };
          const move = moves[event.key];
          if (!move) return;
          event.preventDefault();
          const nx = Math.min(100, Math.max(0, x + move[0]));
          const ny = Math.min(100, Math.max(0, y + move[1]));
          onChange(`${nx}% ${ny}%`);
        }}
        className="relative mt-3 cursor-crosshair overflow-hidden rounded-sm border border-line outline-none focus:border-ember"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" draggable={false} className="block w-full select-none" />
        <span
          className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ember bg-ember/25"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
        <figure>
          <div
            className="h-24 rounded-sm border border-line bg-cover"
            style={{ backgroundImage: `url(${src})`, backgroundPosition: position }}
          />
          <figcaption className="mt-1 font-mono text-[10px] text-muted">Home card</figcaption>
        </figure>
        <figure>
          <div
            className="aspect-video rounded-sm border border-line bg-cover"
            style={{ backgroundImage: `url(${src})`, backgroundPosition: position }}
          />
          <figcaption className="mt-1 font-mono text-[10px] text-muted">Case study</figcaption>
        </figure>
      </div>
      <button
        type="button"
        onClick={() => onChange("50% 50%")}
        className="mt-2 font-mono text-[11px] text-muted hover:text-text"
      >
        Reset to centre
      </button>
    </div>
  );
}
