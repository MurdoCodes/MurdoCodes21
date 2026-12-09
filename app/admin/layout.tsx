export const dynamic = "force-dynamic";
// Never reuse cached Supabase responses in the dashboard (the public pages
// cache the same queries for 60 seconds).
export const fetchCache = "force-no-store";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="relative z-5 min-h-screen bg-bg">{children}</div>;
}
