import Link from "next/link";

import { activeExecutionHref } from "../active-execution";

export function FollowLink({ error }: { error: unknown }) {
  const href = activeExecutionHref(error);
  if (!href) return null;
  return (
    <Link
      href={href}
      className="-my-2.5 ml-1 inline-block rounded-md py-2.5 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      Acompanhar
    </Link>
  );
}
