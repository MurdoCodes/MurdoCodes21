import { notFound } from "next/navigation";
import ProjectEditor from "@/components/admin/ProjectEditor";
import { listAdminProjects, listProjectImages } from "@/lib/admin";

export default async function EditProjectPage({ params }: { params: { id: string } }) {
  const [{ projects }, images] = await Promise.all([listAdminProjects(), listProjectImages()]);
  const project = projects.find((p) => p.id === params.id);
  if (!project) notFound();

  return (
    <ProjectEditor
      key={project.id}
      project={project}
      allProjects={projects.map(({ id, name }) => ({ id, name }))}
      images={images}
    />
  );
}
