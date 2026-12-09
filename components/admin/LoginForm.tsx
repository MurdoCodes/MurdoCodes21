"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    try {
      const supabase = createBrowserSupabase();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(signInError.message);
        setPending(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {error && (
        <p className="text-sm text-ember border border-ember/40 rounded-sm px-4 py-3">{error}</p>
      )}
      <label className="block">
        <span className="section-tag">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          className="mt-2 w-full bg-card border border-line rounded-sm px-3 py-2.5 text-sm outline-none focus:border-ember"
        />
      </label>
      <label className="block">
        <span className="section-tag">Password</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-2 w-full bg-card border border-line rounded-sm px-3 py-2.5 text-sm outline-none focus:border-ember"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="bg-ember text-bg font-semibold text-sm px-6 py-3 rounded-sm disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
