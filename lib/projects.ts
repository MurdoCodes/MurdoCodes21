import { createAnonClient } from "@/lib/supabase/anon";
import { getStaticProjects, type Project } from "@/data/projects";

type ProjectRow = {
  id: string;
  slug: string;
  name: string;
  image: string;
  image_position?: string | null;
  summary: string;
  problem: string;
  role: string;
  outcome: string;
  stack: string[] | null;
  highlights: string[] | null;
  features: string[] | null;
  live_url: string | null;
  code_url: string | null;
  sort_order: number | null;
};

export function mapProjectRow(row: ProjectRow): Project {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    image: row.image,
    imagePosition: row.image_position ?? undefined,
    summary: row.summary,
    problem: row.problem,
    role: row.role,
    outcome: row.outcome,
    stack: row.stack ?? [],
    highlights: row.highlights ?? [],
    features: row.features ?? [],
    liveUrl: row.live_url ?? undefined,
    codeUrl: row.code_url ?? undefined,
    sortOrder: row.sort_order ?? 0,
  };
}

export async function getProjects(): Promise<Project[]> {
  const supabase = createAnonClient();
  if (!supabase) return getStaticProjects();

  try {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data?.length) return getStaticProjects();
    return (data as ProjectRow[]).map(mapProjectRow);
  } catch {
    return getStaticProjects();
  }
}

export async function getProjectBySlug(slug: string): Promise<Project | undefined> {
  const projects = await getProjects();
  return projects.find((project) => project.slug === slug);
}
