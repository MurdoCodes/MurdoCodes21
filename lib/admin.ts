import { createServerSupabase } from "@/lib/supabase/server";

export function adminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
}

export async function getAdminUser() {
  const supabase = createServerSupabase();
  if (!supabase) return { supabase: null, user: null, email: "" };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const email = adminEmail();
  if (!user?.email || !email || user.email.toLowerCase() !== email) {
    return { supabase, user: null, email };
  }

  return { supabase, user, email };
}

export { slugify } from "@/lib/text";

/**
 * Images in public/projects, for the editor's image picker.
 * Returns [] where the folder is not on disk (some serverless hosts);
 * the editor then still accepts a typed path.
 */
export async function listProjectImages(): Promise<string[]> {
  try {
    const { readdir } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const files = await readdir(join(process.cwd(), "public", "projects"));
    return files
      .filter((file) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(file))
      .sort()
      .map((file) => `/projects/${file}`);
  } catch {
    return [];
  }
}

/** Every project row for the dashboard, in display order. */
export async function listAdminProjects() {
  const { createAnonClient } = await import("@/lib/supabase/anon");
  const { mapProjectRow } = await import("@/lib/projects");
  const reader = createAnonClient({ fresh: true });
  if (!reader) return { projects: [], error: "Supabase is not configured." };

  const { data, error } = await reader.from("projects").select("*").order("sort_order", { ascending: true });
  if (error) return { projects: [], error: error.message };
  return {
    projects: (data ?? []).map(mapProjectRow).filter((p): p is typeof p & { id: string } => Boolean(p.id)),
    error: "",
  };
}
