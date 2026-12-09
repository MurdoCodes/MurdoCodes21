import LoginForm from "@/components/admin/LoginForm";

export default function AdminLoginPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  return (
    <main className="px-6 py-16 max-w-md mx-auto">
      <p className="section-tag mb-4">ADMIN</p>
      <h1 className="font-display text-4xl font-medium">Sign in</h1>
      <p className="text-muted text-sm leading-relaxed mt-3 mb-8">
        Use the Supabase user whose email matches ADMIN_EMAIL.
      </p>
      {configured ? (
        <LoginForm />
      ) : (
        <p className="text-sm text-ember">
          Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env, then restart the dev server.
        </p>
      )}
    </main>
  );
}
