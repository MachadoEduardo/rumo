"use client";

import { ChevronDown, LogOut, MonitorSmartphone } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";

import { useCurrentUser } from "../hooks/use-current-user";
import { useSignOut } from "../hooks/use-session-actions";
import { SignOutEverywhereDialog } from "./sign-out-everywhere-dialog";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

const itemClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-base transition-colors outline-none select-none data-highlighted:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-5 [&_svg]:text-muted-foreground";

// Red at rest, not only on hover: on touch screens there is no hover to warn the person.
const dangerItemClass =
  "text-danger data-highlighted:bg-danger-bg data-highlighted:text-danger-hover [&_svg]:text-danger";

export function AccountMenu() {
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
    return <Skeleton className="size-11 rounded-full" />;
  }

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger
          ref={menuTriggerRef}
          aria-label={`Conta de ${user.name}`}
          className="inline-flex h-11 items-center gap-2 rounded-full p-1 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 data-[state=open]:bg-muted sm:pr-3"
        >
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full bg-brand-100 font-heading text-sm font-bold text-brand-800"
          >
            {initialsOf(user.name)}
          </span>
          <span className="hidden max-w-40 truncate font-medium sm:block">{user.name}</span>
          <ChevronDown
            aria-hidden="true"
            className="hidden size-4 text-muted-foreground sm:block"
          />
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 w-72 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-card data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            <DropdownMenu.Label className="px-3 py-2">
              <span className="block truncate font-semibold">{user.name}</span>
              <span className="block truncate text-sm text-muted-foreground">{user.email}</span>
            </DropdownMenu.Label>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              disabled={signOut.isPending}
              onSelect={handleSignOut}
              className={itemClass}
            >
              <LogOut aria-hidden="true" />
              Sair
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => setIsConfirmingSignOutEverywhere(true)}
              className={cn(itemClass, dangerItemClass)}
            >
              <MonitorSmartphone aria-hidden="true" />
              Sair de todos os dispositivos
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <SignOutEverywhereDialog
        open={isConfirmingSignOutEverywhere}
        onOpenChange={setIsConfirmingSignOutEverywhere}
        returnFocusRef={menuTriggerRef}
      />
    </>
  );
}
