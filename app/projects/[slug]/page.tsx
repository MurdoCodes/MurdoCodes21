import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import Contours from "@/components/Contours";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import { getProjectBySlug, getProjects } from "@/lib/projects";
import { paragraphs } from "@/lib/text";

export const revalidate = 60;

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const project = await getProjectBySlug(params.slug);
  if (!project) return {};
  return {
    title: `${project.name} | MurdoCodes`,
    description: project.summary,
  };
}

export default async function ProjectPage({ params }: { params: { slug: string } }) {
  const project = await getProjectBySlug(params.slug);
  if (!project) notFound();

  return (
    <>
      <Contours />
      <Nav />

      <article className="relative z-5 px-6 md:px-16 py-16 max-w-3xl mx-auto">
        <Link href="/#work" className="font-mono text-xs text-ember hover:underline">
          ← Back to projects
        </Link>

        <Reveal className="mt-8">
          <div className="section-tag mb-4">CASE STUDY</div>
          <h1 className="font-display text-4xl md:text-5xl font-medium leading-tight">
            {project.name}
          </h1>
          <p className="text-muted mt-5 text-lg leading-relaxed">{project.summary}</p>

          <div className="relative mt-8 aspect-video w-full overflow-hidden rounded-md border border-line">
            <Image
              src={project.image}
              alt={project.name}
              fill
              priority
              className="object-cover"
              style={{ objectPosition: project.imagePosition || "50% 50%" }}
              sizes="(max-width: 768px) 100vw, 768px"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 mt-7">
            {project.stack.map((tag) => (
              <span key={tag} className="stack-tag">{tag}</span>
            ))}
          </div>

          <div className="flex gap-4 mt-8">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-ember text-bg font-semibold text-sm px-6 py-3 rounded-sm"
              >
                Visit live site ↗
              </a>
            )}
          </div>
        </Reveal>

        <div className="grid md:grid-cols-2 gap-10 mt-16">
          {project.highlights.length > 0 && (
            <Reveal>
              <h2 className="section-tag mb-4">HIGHLIGHTS</h2>
              <ul className="space-y-2.5 text-[15px] leading-relaxed text-muted list-disc pl-4">
                {project.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Reveal>
          )}
          {project.features.length > 0 && (
            <Reveal delay={100}>
              <h2 className="section-tag mb-4">WHAT IT DOES</h2>
              <ul className="space-y-2.5 text-[15px] leading-relaxed text-muted list-disc pl-4">
                {project.features.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Reveal>
          )}
        </div>

        <div className="space-y-12 mt-16">
          <Reveal>
            <h2 className="section-tag mb-3">THE PROBLEM</h2>
            {paragraphs(project.problem).map((para, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-muted mb-4 last:mb-0">{para}</p>
            ))}
          </Reveal>
          <Reveal>
            <h2 className="section-tag mb-3">MY ROLE</h2>
            {paragraphs(project.role).map((para, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-muted mb-4 last:mb-0">{para}</p>
            ))}
          </Reveal>
          <Reveal>
            <h2 className="section-tag mb-3">THE OUTCOME</h2>
            {paragraphs(project.outcome).map((para, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-muted mb-4 last:mb-0">{para}</p>
            ))}
          </Reveal>
        </div>
      </article>

      <Footer />
    </>
  );
}
