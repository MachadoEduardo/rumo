import Link from "next/link";

import type { ContactField } from "../api";
import { contactNoticeText } from "../contact-notice-text";

type ContactNoticeProps = { missing: ContactField[]; editHref: string };

export function ContactNotice({ missing, editHref }: ContactNoticeProps) {
  const { message, action } = contactNoticeText(missing);

  return (
    <div className="text-sm leading-5 font-medium">
      <p>{message}</p>
      <Link
        href={editHref}
        className="-mb-2 inline-flex min-h-11 items-center rounded-lg font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        {action}
      </Link>
    </div>
  );
}
