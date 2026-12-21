"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

const UNDO_DURATION_MS = 8000;

type UndoToastOptions = {
  description?: string;
  /** Without it, the toast only says what happened. */
  undo?: () => void;
};

/** An undo only works while its page is open, so its toast leaves the screen with it. */
export function useUndoToasts() {
  const toastIds = useRef(new Set<string | number>());

  useEffect(() => {
    const ids = toastIds.current;
    return () => {
      ids.forEach((id) => toast.dismiss(id));
      ids.clear();
    };
  }, []);

  return (message: string, { description, undo }: UndoToastOptions) => {
    const id = toast(message, {
      description,
      duration: UNDO_DURATION_MS,
      action: undo && { label: "Desfazer", onClick: undo },
    });
    toastIds.current.add(id);
  };
}
