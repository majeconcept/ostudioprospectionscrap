"use client";

import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  total: number;
  pageSize: number;
  currentPage: number;
}

export function Pager({ total, pageSize, currentPage }: Props) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const totalPages = Math.ceil(total / pageSize);

  if (totalPages <= 1) return null;

  function href(p: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(p));
    return `${pathname}?${params.toString()}`;
  }

  const pages: (number | "…")[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 2) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "…") {
      pages.push("…");
    }
  }

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border">
      <p className="text-xs text-muted-foreground">
        {Math.min((currentPage - 1) * pageSize + 1, total)}–{Math.min(currentPage * pageSize, total)} sur {total}
      </p>
      <div className="flex items-center gap-1">
        {currentPage > 1 ? (
          <Link href={href(currentPage - 1)} className="inline-flex items-center justify-center h-7 w-7 rounded hover:bg-accent transition-colors">
            <ChevronLeft className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex items-center justify-center h-7 w-7 text-muted-foreground opacity-40">
            <ChevronLeft className="h-4 w-4" />
          </span>
        )}

        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`ellipsis-${i}`} className="inline-flex items-center justify-center h-7 w-7 text-xs text-muted-foreground">…</span>
          ) : (
            <Link
              key={p}
              href={href(p)}
              className={`inline-flex items-center justify-center h-7 w-7 rounded text-xs font-mono transition-colors ${
                p === currentPage
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent text-muted-foreground"
              }`}
            >
              {p}
            </Link>
          )
        )}

        {currentPage < totalPages ? (
          <Link href={href(currentPage + 1)} className="inline-flex items-center justify-center h-7 w-7 rounded hover:bg-accent transition-colors">
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex items-center justify-center h-7 w-7 text-muted-foreground opacity-40">
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );
}
