import ProjectEditor from "@/components/admin/ProjectEditor";
import { listAdminProjects, listProjectImages } from "@/lib/admin";

export default async function NewProjectPage() {
  const [{ projects }, images] = await Promise.all([listAdminProjects(), listProjectImages()]);
  const nextSortOrder = projects.reduce((max, p) => Math.max(max, p.sortOrder + 1), 0);

  return (
    <ProjectEditor
      allProjects={projects.map(({ id, name }) => ({ id, name }))}
      images={images}
      nextSortOrder={nextSortOrder}
    />
  );
}
