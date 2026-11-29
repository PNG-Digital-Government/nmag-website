import type { Metadata } from "next";
import { isMock } from "@/lib/amplify-config";
import { AdminApp } from "./AdminApp";
import { NotConnected } from "./NotConnected";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  return isMock ? <NotConnected /> : <AdminApp />;
}
