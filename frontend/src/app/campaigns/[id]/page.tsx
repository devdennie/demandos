import type { Metadata } from "next";
import { Suspense } from "react";

import { CampaignView } from "@/components/campaign-view";
import { LoadingBlock } from "@/components/ui";

export const metadata: Metadata = { title: "Campaign" };

// Shells for the ids a demo ledger can reach. The brief itself is loaded in the browser.
export function generateStaticParams() {
  return Array.from({ length: 96 }, (_, index) => ({ id: String(index + 1) }));
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingBlock label="Opening the brief…" />}>
      <CampaignScreen params={params} />
    </Suspense>
  );
}

async function CampaignScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignView id={id} />;
}
