"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  KanbanSquare,
  Map,
  Rss,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/prospects", label: "Prospects", icon: Users },
  { href: "/prospects/new", label: "Ajouter", icon: UserPlus },
  { href: "/pipeline", label: "Pipeline", icon: KanbanSquare },
  { href: "/map", label: "Carte", icon: Map },
  { href: "/veille", label: "Veille", icon: Rss },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 border-r border-border bg-card flex flex-col shrink-0">
      <div className="p-4 border-b border-border">
        <h1 className="text-lg font-semibold tracking-tight">ProspectVD</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Canton de Vaud</p>
      </div>
      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border">
        <p className="text-xs text-muted-foreground font-mono">v0.1.0</p>
      </div>
    </aside>
  );
}
