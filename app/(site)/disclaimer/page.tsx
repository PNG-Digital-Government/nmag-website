import type { Metadata } from "next";
import { LegalPage, legalTitle } from "@/components/LegalPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await legalTitle("disclaimer") };
}

export default function DisclaimerPage() {
  return <LegalPage id="disclaimer" />;
}
