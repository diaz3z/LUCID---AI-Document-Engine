"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Upload, WandSparkles } from "lucide-react";

export default function NavBar() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5">
        <Link href="/" className="text-white font-semibold tracking-tight">
          LUCID <span className="font-serif italic font-normal text-accent">Engine</span>
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink href="/upload" active={pathname === "/upload"}>
            <Upload size={15} />
            Upload
          </NavLink>
          <NavLink href="/result" active={pathname === "/result"}>
            <WandSparkles size={15} />
            Result
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
        active
          ? "text-white bg-white/10"
          : "text-foreground hover:text-white hover:bg-white/5"
      }`}
    >
      {children}
    </Link>
  );
}
