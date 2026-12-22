"use client";

import { Menu, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";

import { Button } from "@/shared/ui/button";

import { MainNav } from "./main-nav";

export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = isOpen ? X : Menu;

  return (
    // Not modal, so the button in the header keeps closing the menu it opened.
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen} modal={false}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" className="px-4 text-brand-700 hover:bg-brand-50">
          <Icon aria-hidden="true" strokeWidth={1.75} />
          Menu
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 top-16 bottom-0 z-40 duration-200 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <Dialog.Close aria-hidden="true" tabIndex={-1} className="absolute inset-0 bg-navy/25" />
          <div className="relative animate-in rounded-b-2xl border-b border-border bg-background px-5 pt-2 pb-4 shadow-card duration-300 ease-out slide-in-from-top-3">
            <MainNav onNavigate={() => setIsOpen(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
