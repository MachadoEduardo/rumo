import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-3 inline-flex h-11 items-center gap-2 rounded-full px-3 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
      {label}
    </Link>
  );
}
