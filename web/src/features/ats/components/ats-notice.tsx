import Link from "next/link";

export type AtsNoticeContent = { message: string; action?: string };

export function AtsNotice({ message, action, href }: AtsNoticeContent & { href: string }) {
  return (
    <div className="text-sm leading-5 font-medium">
      <p>{message}</p>
      {action && (
        <Link
          href={href}
          className="-mb-2 inline-flex min-h-11 items-center rounded-lg font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {action}
        </Link>
      )}
    </div>
  );
}
