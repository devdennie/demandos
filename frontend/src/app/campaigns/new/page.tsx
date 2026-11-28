import type { Metadata } from "next";
import { Suspense } from "react";

import { CampaignBuilder } from "@/components/campaign-builder";
import { LoadingBlock } from "@/components/ui";

export const metadata: Metadata = { title: "New campaign" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading the gap…" />}>
      <CampaignBuilder />
    </Suspense>
  );
}
