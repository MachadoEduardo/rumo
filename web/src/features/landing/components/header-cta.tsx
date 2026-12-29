"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { IS_DEMO_MODE } from "@/shared/lib/demo-mode";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { SIGN_UP_HREF, SIGN_UP_LABEL } from "../landing-links";

const HEADER_HEIGHT = 64;

/** True between the hero button leaving the screen and the closing one showing up. */
function useIsBetweenPageButtons(): boolean {
  const [isBetween, setIsBetween] = useState(false);

  useEffect(() => {
    const hero = document.querySelector("[data-hero-cta]");
    const final = document.querySelector("[data-final-cta]");
    if (!hero || !final) return;

    // An IntersectionObserver stays silent when a jump takes a button from below to above.
    function update() {
      const isHeroPassed = hero!.getBoundingClientRect().bottom <= HEADER_HEIGHT;
      const isFinalReached = final!.getBoundingClientRect().top < window.innerHeight;
      setIsBetween(isHeroPassed && !isFinalReached);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return isBetween;
}

/** From `sm` up the button is always there; phones only get it when no other one is in sight. */
export function HeaderCta() {
  const isShownOnPhones = useIsBetweenPageButtons();

  return (
    <Button
      asChild
      data-phone-cta={isShownOnPhones || undefined}
      className={cn(
        "max-sm:px-4 sm:inline-flex",
        isShownOnPhones ? "animate-in duration-200 fade-in" : "hidden",
      )}
    >
      <Link href={SIGN_UP_HREF}>
        <span className="sm:hidden">{IS_DEMO_MODE ? SIGN_UP_LABEL : "Analisar currículo"}</span>
        <span className="hidden sm:inline">{SIGN_UP_LABEL}</span>
      </Link>
    </Button>
  );
}
