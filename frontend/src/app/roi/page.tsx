import type { Metadata } from "next";
import { Suspense } from "react";

import { RoiView } from "@/components/roi-view";
import { LoadingBlock } from "@/components/ui";

export const metadata: Metadata = { title: "Return" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading the ledger…" />}>
      <RoiView />
    </Suspense>
  );
}
