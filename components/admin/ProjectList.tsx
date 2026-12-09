"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Reorder, useDragControls } from "framer-motion";
import type { Project } from "@/data/projects";
import { reorderProjects } from "@/app/admin/actions";
import DeleteProjectButton from "./DeleteProjectButton";
import GripIcon from "./GripIcon";

type Row = Project & { id: string };

export default function ProjectList({ projects }: { projects: Row[] }) {
  const router = useRouter();
  const [order, setOrder] = useState<Row[]>(projects);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const changed = useMemo(
    () => order.some((project, index) => project.id !== projects[index]?.id),
    [order, projects],
  );

  const filtered = query.trim()
    ? order.filter((p) =>
        `${p.name} ${p.slug} ${p.summary} ${p.stack.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : null;

  function saveOrder() {
    setError("");
    startTransition(async () => {
      const result = await reorderProjects(order.map((p) => p.id));
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search projects, stack…"
          className="min-w-[14rem] flex-1 rounded-sm border border-line bg-card px-3 py-2 text-sm outline-none focus:border-ember"
        />
        {changed && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOrder(projects)}
              className="font-mono text-xs text-muted hover:text-text"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={saveOrder}
              disabled={pending}
              className="rounded-sm bg-ember px-4 py-2 text-sm font-semibold text-bg disabled:opacity-60"
            >
              {pending ? "Saving…" : "Save order"}
            </button>
          </div>
        )}
      </div>
      <p className="mt-2 font-mono text-[11px] text-muted">
        {filtered ? `${filtered.length} of ${order.length}` : "Drag the handle to set the order on the home page."}
      </p>
      {error && <p className="mt-3 text-sm text-ember">{error}</p>}

      {filtered ? (
        <ul className="mt-4 space-y-2.5">
          {filtered.map((project) => (
            <li key={project.id}>
              <Card project={project} position={order.indexOf(project) + 1} />
            </li>
          ))}
          {filtered.length === 0 && <li className="py-6 text-sm text-muted">No projects match.</li>}
        </ul>
      ) : (
        <Reorder.Group axis="y" values={order} onReorder={setOrder} className="mt-4 space-y-2.5">
          {order.map((project, index) => (
            <DraggableCard key={project.id} project={project} position={index + 1} />
          ))}
        </Reorder.Group>
      )}
    </div>
  );
}

function DraggableCard({ project, position }: { project: Row; position: number }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={project} dragListener={false} dragControls={controls} className="relative">
      <Card
        project={project}
        position={position}
        handle={
          <button
            type="button"
            aria-label={`Drag ${project.name}`}
            onPointerDown={(event) => {
              event.preventDefault();
              controls.start(event);
            }}
            className="grid cursor-grab touch-none place-items-center px-1 py-1 text-muted hover:text-text active:cursor-grabbing"
          >
            <GripIcon />
          </button>
        }
      />
    </Reorder.Item>
  );
}

function Card({ project, position, handle }: { project: Row; position: number; handle?: React.ReactNode }) {
  const gaps = [
    !project.problem && "problem",
    !project.role && "role",
    !project.outcome && "outcome",
    project.highlights.length < 2 && "highlights",
  ].filter(Boolean) as string[];

  return (
    <div className="group flex items-center gap-4 rounded-md border border-line bg-card p-3 transition-colors hover:border-muted/40">
      <div className="flex w-9 shrink-0 flex-col items-center gap-1">
        {handle}
        <span className="font-mono text-[10px] text-muted">{String(position).padStart(2, "0")}</span>
      </div>

      <Link href={`/admin/projects/${project.id}`} className="flex min-w-0 flex-1 items-center gap-4">
        <div className="h-16 w-28 shrink-0 overflow-hidden rounded-sm border border-line bg-bg">
          {project.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.image} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-lg leading-tight group-hover:text-ember">{project.name}</p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-muted">/projects/{project.slug}</p>
          <p className="mt-1.5 flex flex-wrap gap-x-3 font-mono text-[11px] text-muted">
            <span>{project.highlights.length} highlights</span>
            <span>{project.features.length} features</span>
            <span>{project.stack.length} stack</span>
            {gaps.length > 0 && <span className="text-ember">missing: {gaps.join(", ")}</span>}
          </p>
        </div>
      </Link>

      <div className="flex shrink-0 items-center gap-4 pr-1">
        <Link href={`/admin/projects/${project.id}`} className="font-mono text-xs text-ember hover:underline">
          Edit
        </Link>
        <a
          href={`/projects/${project.slug}`}
          target="_blank"
          rel="noreferrer"
          className="hidden font-mono text-xs text-muted hover:text-text sm:inline"
        >
          View ↗
        </a>
        <DeleteProjectButton id={project.id} slug={project.slug} name={project.name} />
      </div>
    </div>
  );
}
