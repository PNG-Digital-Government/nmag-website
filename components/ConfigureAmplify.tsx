"use client";

import { Amplify } from "aws-amplify";
import { amplifyOutputs, isMock } from "@/lib/amplify-config";

/*
 * Configures Amplify once for the browser (forms, Admin Panel).
 * ssr: true keeps staff sign-in tokens in cookies, so the server-side Admin
 * gate (middleware.ts) can check them.
 */
if (!isMock && amplifyOutputs) {
  Amplify.configure(amplifyOutputs, { ssr: true });
}

export function ConfigureAmplify() {
  return null;
}
