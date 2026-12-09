"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { seedBuiltInProjects } from "@/app/admin/actions";

export default function SeedButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    setError("");
    const result = await seedBuiltInProjects();
    if (result.error) {
      setError(result.error);
      setPending(false);
      return;
    }
    router.refresh();
    setPending(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="font-mono text-xs text-ember hover:underline disabled:opacity-60"
      >
        {pending ? "Loading…" : "Load built-in case studies"}
      </button>
      {error && <p className="text-sm text-ember mt-2">{error}</p>}
    </div>
  );
}
