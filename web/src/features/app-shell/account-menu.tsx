"use client";

import { ChevronDown, LogOut, MonitorSmartphone } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { SignOutEverywhereDialog } from "@/features/auth/components/sign-out-everywhere-dialog";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useSignOut } from "@/features/auth/hooks/use-session-actions";
import { cn } from "@/shared/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Skeleton } from "@/shared/ui/skeleton";

import { SidebarLabel } from "./sidebar-text";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function AccountMenu({ placement }: { placement: "header" | "sidebar" }) {
  const isInSidebar = placement === "sidebar";
  const { user } = useCurrentUser();
  const signOut = useSignOut();
  const [isConfirmingSignOutEverywhere, setIsConfirmingSignOutEverywhere] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  function handleSignOut() {
    const toastId = toast.loading("Saindo da conta...");
    signOut.mutate(undefined, {
      onError: (error) => toast.error(error.message, { id: toastId }),
    });
  }

  if (!user) {
    return <Skeleton className={cn("size-11 rounded-full", isInSidebar && "ml-0.5")} />;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={menuTriggerRef}
          aria-label={`Conta de ${user.name}`}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-full p-1 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted",
            isInSidebar ? "w-full overflow-hidden pl-1.5 font-medium" : "sm:pr-3",
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-heading text-sm font-bold text-brand-800"
          >
            {initialsOf(user.name)}
          </span>
          {isInSidebar ? (
            <SidebarLabel>{user.name}</SidebarLabel>
          ) : (
            <>
              <span className="hidden max-w-40 truncate font-medium sm:block">{user.name}</span>
              <ChevronDown
                aria-hidden="true"
                className="hidden size-4 text-muted-foreground sm:block"
              />
            </>
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side={isInSidebar ? "top" : "bottom"}
          align={isInSidebar ? "start" : "end"}
          sideOffset={8}
          className="w-72"
        >
          <DropdownMenuLabel>
            <span className="block truncate font-semibold">{user.name}</span>
            <span className="block truncate text-sm text-muted-foreground">{user.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={signOut.isPending}
            onSelect={handleSignOut}
            className="data-disabled:pointer-events-none data-disabled:opacity-50"
          >
            <LogOut aria-hidden="true" />
            Sair
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setIsConfirmingSignOutEverywhere(true)}
            variant="danger"
            className="[&_svg]:text-danger"
          >
            <MonitorSmartphone aria-hidden="true" />
            Sair de todos os dispositivos
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutEverywhereDialog
        open={isConfirmingSignOutEverywhere}
        onOpenChange={setIsConfirmingSignOutEverywhere}
        returnFocusRef={menuTriggerRef}
      />
    </>
  );
}
