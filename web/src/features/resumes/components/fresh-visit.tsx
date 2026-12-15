"use client";

import { type ReactNode, useLayoutEffect, useState } from "react";

/**
 * Next hides a visited page instead of removing it, and brings it back as it was: an upload
 * still "sending", a finished import, another resume's anchors. This removes the content while
 * the page is hidden, so every visit starts from the saved data.
 */
export function FreshVisit({ children }: { children: ReactNode }) {
  const [isVisible, setIsVisible] = useState(true);

  useLayoutEffect(() => {
    // Effects running again is the only sign React gives that a hidden page is back.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsVisible(true);
    return () => setIsVisible(false);
  }, []);

  return isVisible ? children : null;
}
