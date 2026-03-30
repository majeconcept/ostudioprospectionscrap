"use client";

import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";

interface Props {
  column: string;
  children: React.ReactNode;
  className?: string;
}

export function SortLink({ column, children, className }: Props) {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const currentSort = searchParams.get("sort");
  const currentOrder = searchParams.get("order") ?? "asc";

  const isActive = currentSort === column;
  const nextOrder = isActive && currentOrder === "asc" ? "desc" : "asc";

  const params = new URLSearchParams(searchParams.toString());
  params.set("sort", column);
  params.set("order", nextOrder);

  return (
    <Link
      href={`${pathname}?${params.toString()}`}
      className={`inline-flex items-center gap-1 hover:text-foreground transition-colors select-none ${
        isActive ? "text-foreground" : "text-muted-foreground"
      } ${className ?? ""}`}
    >
      {children}
      {isActive ? (
        currentOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
      ) : (
        <ChevronsUpDown className="h-3 w-3 opacity-40" />
      )}
    </Link>
  );
}
