import Link from "next/link";

type AtsNoticeProps = { message: string; action: string; href: string };

export function AtsNotice({ message, action, href }: AtsNoticeProps) {
  return (
    <div className="text-sm leading-5 font-medium">
      <p>{message}</p>
      <Link
        href={href}
        className="-mb-2 inline-flex min-h-11 items-center rounded-lg font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        {action}
      </Link>
    </div>
  );
}
