"use client";

import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      icons={{
        success: <CircleCheck className="size-5 text-success" />,
        info: <Info className="size-5 text-brand-600" />,
        warning: <TriangleAlert className="size-5 text-warning" />,
        error: <CircleAlert className="size-5 text-danger" />,
        loading: <LoaderCircle className="size-5 animate-spin text-brand-600" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-xl !border !border-border !bg-card !font-sans !text-base !text-foreground !shadow-card",
          description: "!text-muted-foreground",
          actionButton:
            "!h-11 !rounded-full !bg-brand-50 !px-4 !text-base !font-semibold !text-brand-700",
        },
      }}
    />
  );
}
