"use client";

import type { Project } from "@/data/projects";
import ProjectCard from "@/components/ProjectCard";
import { paragraphs } from "@/lib/text";

/** Case-study page as the public site renders it, without nav or scroll animation. */
export function CaseStudyPreview({ project }: { project: Project }) {
  const sections: [string, string][] = [
    ["THE PROBLEM", project.problem],
    ["MY ROLE", project.role],
    ["THE OUTCOME", project.outcome],
  ];

  return (
    <article className="px-6 py-8">
      <span className="font-mono text-xs text-ember">← Back to projects</span>
      <div className="section-tag mb-3 mt-6">CASE STUDY</div>
      <h1 className="font-display text-3xl font-medium leading-tight">
        {project.name || <span className="text-muted">Project name</span>}
      </h1>
      <p className="mt-4 leading-relaxed text-muted">
        {project.summary || "The summary appears here."}
      </p>

      <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-md border border-line bg-card">
        {project.image ? (
          // A plain img, so a half-typed path does not break the preview.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.image}
            alt=""
            className="h-full w-full object-cover"
            style={{ objectPosition: project.imagePosition || "50% 50%" }}
          />
        ) : (
          <div className="grid h-full place-items-center font-mono text-xs text-muted">No image</div>
        )}
      </div>

      {project.stack.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {project.stack.map((tag, i) => (
            <span key={`${tag}-${i}`} className="stack-tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {project.liveUrl && (
        <span className="mt-6 inline-block rounded-sm bg-ember px-5 py-2.5 text-sm font-semibold text-bg">
          Visit live site ↗
        </span>
      )}

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {project.highlights.length > 0 && <PreviewList title="HIGHLIGHTS" items={project.highlights} />}
        {project.features.length > 0 && <PreviewList title="WHAT IT DOES" items={project.features} />}
      </div>

      <div className="mt-10 space-y-8">
        {sections.map(([title, text]) => (
          <section key={title}>
            <h2 className="section-tag mb-2.5">{title}</h2>
            {paragraphs(text).length ? (
              paragraphs(text).map((para, i) => (
                <p key={i} className="mb-3 text-[15px] leading-relaxed text-muted last:mb-0">
                  {para}
                </p>
              ))
            ) : (
              <p className="text-[15px] italic text-muted/50">Empty</p>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}

function PreviewList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="section-tag mb-3">{title}</h2>
      <ul className="list-disc space-y-2 pl-4 text-[15px] leading-relaxed text-muted">
        {items.map((item, i) => (
          <li key={`${item}-${i}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** The card exactly as it appears in the home page's work section. */
export function CardPreview({ project }: { project: Project }) {
  return (
    <div className="p-6">
      <div className="mx-auto max-w-md">
        <ProjectCard project={project} />
      </div>
      <p className="mt-4 text-center font-mono text-[11px] text-muted">
        The card shows the first two highlights and three stack tags.
      </p>
    </div>
  );
}
