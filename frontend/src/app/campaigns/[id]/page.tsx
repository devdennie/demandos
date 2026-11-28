import type { Metadata } from "next";
import { Suspense } from "react";

import { CampaignView } from "@/components/campaign-view";
import { LoadingBlock } from "@/components/ui";

export const metadata: Metadata = { title: "Campaign" };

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
