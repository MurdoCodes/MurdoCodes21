"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getStaticProjects } from "@/data/projects";
import { getAdminUser, slugify } from "@/lib/admin";

export type ActionState = {
  error?: string;
};

export type ProjectInput = {
  id?: string;
  slug: string;
  name: string;
  image: string;
  imagePosition?: string;
  summary: string;
  problem: string;
  role: string;
  outcome: string;
  stack: string[];
  highlights: string[];
  features: string[];
  liveUrl?: string;
  sortOrder: number;
};

export type SaveResult = {
  error?: string;
  id?: string;
  slug?: string;
  savedAt?: string;
};

function revalidateProject(...slugs: string[]) {
  revalidatePath("/");
  revalidatePath("/admin");
  for (const slug of slugs) {
    if (slug) revalidatePath(`/projects/${slug}`);
  }
}

async function requireAdmin() {
  const session = await getAdminUser();
  if (!session.supabase || !session.user) {
    return { ...session, error: "Sign in with the admin email to edit projects." };
  }
  return { ...session, error: undefined };
}

const POSITION = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/;

function friendlyError(error: { code?: string; message: string }): string {
  if (/image_position/.test(error.message)) {
    return "Your projects table is missing the image_position column. In the Supabase SQL editor run: alter table public.projects add column if not exists image_position text not null default '50% 50%';";
  }
  if (error.code === "42501" || /row-level security/i.test(error.message)) {
    return "Supabase refused the write. Add your ADMIN_EMAIL to public.admin_allowlist in the SQL editor.";
  }
  if (error.code === "23505") return "That slug is already used by another project.";
  return error.message;
}

function cleanList(items: string[]): string[] {
  return items.map((item) => item.trim()).filter(Boolean);
}

/** Save from the editor. Stays on the page; returns the row id and slug. */
export async function saveProjectInput(input: ProjectInput, previousSlug?: string): Promise<SaveResult> {
  const session = await requireAdmin();
  if (!session.supabase || !session.user) return { error: session.error };

  const name = input.name.trim();
  const slug = slugify(input.slug || name);
  const image = input.image.trim();
  const summary = input.summary.trim();

  if (!name || !slug) return { error: "Name and slug are required." };
  if (!image || !summary) return { error: "Image and summary are required." };

  const liveUrl = input.liveUrl?.trim();
  if (liveUrl && !/^https?:\/\//i.test(liveUrl)) {
    return { error: "Live URL must start with http:// or https://" };
  }

  const imagePosition = input.imagePosition?.trim() || "50% 50%";
  if (!POSITION.test(imagePosition)) return { error: "Image focus must look like 50% 30%." };

  const row = {
    slug,
    name,
    image,
    image_position: imagePosition,
    summary,
    problem: input.problem.trim(),
    role: input.role.trim(),
    outcome: input.outcome.trim(),
    stack: cleanList(input.stack),
    highlights: cleanList(input.highlights),
    features: cleanList(input.features),
    live_url: liveUrl || null,
    sort_order: Number.isFinite(input.sortOrder) ? input.sortOrder : 0,
  };

  const query = input.id
    ? session.supabase.from("projects").update(row).eq("id", input.id).select("id, slug, updated_at").single()
    : session.supabase.from("projects").insert(row).select("id, slug, updated_at").single();

  const { data, error } = await query;
  if (error) return { error: friendlyError(error) };

  revalidateProject(slug, previousSlug && previousSlug !== slug ? previousSlug : "");
  return { id: data.id, slug: data.slug, savedAt: data.updated_at };
}

/** Persist a new order: ids in display order become sort_order 0, 1, 2… */
export async function reorderProjects(ids: string[]): Promise<ActionState> {
  const session = await requireAdmin();
  if (!session.supabase || !session.user) return { error: session.error };

  const results = await Promise.all(
    ids.map((id, index) =>
      session.supabase!.from("projects").update({ sort_order: index }).eq("id", id),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) return { error: friendlyError(failed.error) };

  revalidatePath("/");
  revalidatePath("/admin");
  return {};
}

export async function deleteProject(formData: FormData) {
  const session = await requireAdmin();
  if (!session.supabase || !session.user) return;

  const id = String(formData.get("id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!id) return;

  await session.supabase.from("projects").delete().eq("id", id);
  revalidateProject(slug);
  redirect("/admin");
}

export async function seedBuiltInProjects(): Promise<ActionState> {
  const session = await requireAdmin();
  if (!session.supabase || !session.user) return { error: session.error };

  const rows = getStaticProjects().map((project) => ({
    slug: project.slug,
    name: project.name,
    image: project.image,
    image_position: project.imagePosition ?? "50% 50%",
    summary: project.summary,
    problem: project.problem,
    role: project.role,
    outcome: project.outcome,
    stack: project.stack,
    highlights: project.highlights,
    features: project.features,
    live_url: project.liveUrl ?? null,
    sort_order: project.sortOrder,
  }));

  const { error } = await session.supabase.from("projects").upsert(rows, { onConflict: "slug" });
  if (error) return { error: friendlyError(error) };

  revalidateProject(...getStaticProjects().map((project) => project.slug));
  return {};
}

export async function signOut() {
  const session = await getAdminUser();
  if (session.supabase) await session.supabase.auth.signOut();
  redirect("/admin/login");
}
