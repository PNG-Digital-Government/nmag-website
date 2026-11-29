"use client";

import { signOut } from "aws-amplify/auth";
import { useEffect } from "react";

const IDLE_MS = 30 * 60 * 1000;

/** Signs staff out after 30 minutes without keyboard, mouse or touch activity (as GPHA). */
export function useIdleSignOut(onSignedOut: () => void) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          await signOut();
        } finally {
          onSignedOut();
        }
      }, IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [onSignedOut]);
}
