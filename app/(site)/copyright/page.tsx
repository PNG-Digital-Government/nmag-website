import type { Metadata } from "next";
import { LegalPage, legalTitle } from "@/components/LegalPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await legalTitle("copyright") };
}

export default function CopyrightPage() {
  return <LegalPage id="copyright" />;
}
