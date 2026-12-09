"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { seedBuiltInCertificates } from "@/app/admin/certificate-actions";

export default function CertificateSeedButton({ count }: { count: number }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    setMessage("");
    const result = await seedBuiltInCertificates();
    setPending(false);
    if (result.error) {
      setMessage(result.error);
      return;
    }
    setMessage(result.added ? "" : "All built-in certificates are already here.");
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="font-mono text-xs text-ember hover:underline disabled:opacity-60"
      >
        {pending ? "Loading…" : `Load the ${count} built-in certificates`}
      </button>
      {message && <p className="mt-2 text-sm text-ember">{message}</p>}
    </div>
  );
}
