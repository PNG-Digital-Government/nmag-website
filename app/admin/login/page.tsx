import type { Metadata } from "next";
import { isMock } from "@/lib/amplify-config";
import { NotConnected } from "../NotConnected";
import { LoginClient } from "./LoginClient";

export const metadata: Metadata = { title: "Staff sign-in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return isMock ? <NotConnected /> : <LoginClient />;
}
