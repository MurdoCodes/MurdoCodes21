"use client";

import { deleteProject } from "@/app/admin/actions";

export default function DeleteProjectButton({ id, slug, name }: { id: string; slug: string; name: string }) {
  return (
    <form action={deleteProject}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        className="font-mono text-xs text-muted hover:text-ember"
        onClick={(event) => {
          if (!window.confirm(`Delete ${name}?`)) event.preventDefault();
        }}
      >
        Delete
      </button>
    </form>
  );
}
