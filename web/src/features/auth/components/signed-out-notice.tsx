"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { takeSignedOutMessage } from "@/shared/lib/signed-out-message";

export function SignedOutNotice({ tone = "success" }: { tone?: "success" | "info" }) {
  useEffect(() => {
    const message = takeSignedOutMessage();
    if (message) (tone === "success" ? toast.success : toast)(message);
  }, [tone]);

  return null;
}
