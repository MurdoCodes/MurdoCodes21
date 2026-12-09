import Link from "next/link";
import ProjectList from "@/components/admin/ProjectList";
import SeedButton from "@/components/admin/SeedButton";
import AdminHeader from "@/components/admin/AdminHeader";
import { getAdminUser, listAdminProjects } from "@/lib/admin";

export default async function AdminPage() {
  const { supabase, email } = await getAdminUser();
  let isAdmin = false;
  let tableReady = true;
  let loadError = "";

  if (supabase) {
    const { data, error } = await supabase.rpc("is_admin");
    if (error) {
      tableReady = false;
      loadError = error.message;
    } else {
      isAdmin = Boolean(data);
    }
  }

  const { projects: rows, error: listError } = await listAdminProjects();
  if (listError && /relation|schema cache|does not exist/i.test(listError)) {
    tableReady = false;
  }
  const projects = tableReady ? rows : [];

  return (
    <main className="px-6 py-16 max-w-4xl mx-auto">
      <AdminHeader active="projects" title="Projects" />

      {!tableReady && (
        <div className="mt-8 border border-ember/40 rounded-sm px-4 py-4 text-sm leading-relaxed">
          <p className="text-ember mb-2">The projects table is not ready yet.</p>
          <p className="text-muted">
            Open the Supabase SQL editor and run <span className="text-text">supabase/schema.sql</span>.
            {loadError ? ` (${loadError})` : ""}
          </p>
        </div>
      )}

      {tableReady && !isAdmin && (
        <div className="mt-8 border border-ember/40 rounded-sm px-4 py-4 text-sm leading-relaxed">
          <p className="text-ember mb-2">This account cannot edit rows yet.</p>
          <p className="text-muted mb-3">
            In the Supabase SQL editor, run:
          </p>
          <pre className="bg-card border border-line rounded-sm p-3 text-xs overflow-x-auto text-glacier">{`insert into public.admin_allowlist (email)
values ('${email}')
on conflict (email) do nothing;`}</pre>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-5 mt-8">
        <Link href="/admin/projects/new" className="bg-ember text-bg font-semibold text-sm px-5 py-2.5 rounded-sm">
          New project
        </Link>
        <SeedButton />
        <Link href="/#work" className="font-mono text-xs text-muted hover:text-text">
          View site
        </Link>
      </div>

      {tableReady && listError && <p className="mt-10 text-sm text-ember">{listError}</p>}
      {tableReady && !listError && projects.length === 0 && (
        <p className="mt-10 border-y border-line py-6 text-sm text-muted">
          No rows yet. Load the four built-in case studies, or create a project.
        </p>
      )}
      {projects.length > 0 && <ProjectList key={projects.map((p) => p.id).join()} projects={projects} />}
    </main>
  );
}
