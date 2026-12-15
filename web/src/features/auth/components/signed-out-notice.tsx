"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { takeSignedOutMessage } from "../signed-out-message";

export function SignedOutNotice() {
  useEffect(() => {
    const message = takeSignedOutMessage();
    if (message) toast.success(message);
  }, []);

  return null;
}
