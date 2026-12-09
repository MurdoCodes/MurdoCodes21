import Link from "next/link";
import clsx from "clsx";
import { signOut } from "@/app/admin/actions";

const TABS = [
  { href: "/admin", label: "Projects", key: "projects" },
  { href: "/admin/certificates", label: "Certificates", key: "certificates" },
] as const;

export default function AdminHeader({ active, title }: { active: (typeof TABS)[number]["key"]; title: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <nav className="flex gap-1" aria-label="Admin sections">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={tab.key === active ? "page" : undefined}
              className={clsx(
                "rounded-sm px-3 py-1.5 font-mono text-xs",
                tab.key === active ? "bg-card text-text" : "text-muted hover:text-text",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        <form action={signOut}>
          <button type="submit" className="font-mono text-xs text-muted hover:text-text">
            Sign out
          </button>
        </form>
      </div>
      <p className="section-tag mb-4 mt-10">ADMIN</p>
      <h1 className="font-display text-4xl font-medium">{title}</h1>
    </div>
  );
}
