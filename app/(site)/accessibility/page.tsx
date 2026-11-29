import type { Metadata } from "next";
import { LegalPage, legalTitle } from "@/components/LegalPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await legalTitle("accessibility") };
}

export default function AccessibilityPage() {
  return <LegalPage id="accessibility" />;
}
