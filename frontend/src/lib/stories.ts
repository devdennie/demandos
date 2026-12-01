import type { Opportunity } from "@/lib/types";

const ORDER = [
  "devils-pool",
  "victoria-falls",
  "rhino-walk",
  "zambezi-cruise",
  "livingstone-museum",
  "mukuni-village",
];

function prefer(items: Opportunity[], classification: string): Opportunity | undefined {
  const matching = items.filter((item) => item.classification === classification);
  if (matching.length === 0) return undefined;
  return matching.reduce((best, item) => {
    if (classification === "hotspot") {
      return item.saturation > best.saturation ? item : best;
    }
    return item.score > best.score ? item : best;
  });
}

/** The period an attraction should lead with on a photo card. */
export function storyForAttraction(items: Opportunity[], slug: string): Opportunity | undefined {
  const mine = items.filter((item) => item.attraction_slug === slug);
  if (mine.length === 0) return undefined;
  if (slug === "victoria-falls") {
    return prefer(mine, "hotspot") ?? prefer(mine, "gap") ?? prefer(mine, "watch") ?? mine[0];
  }
  return prefer(mine, "gap") ?? prefer(mine, "watch") ?? prefer(mine, "hotspot") ?? mine[0];
}

export function attractionStories(items: Opportunity[]): Opportunity[] {
  const seen = new Set(items.map((item) => item.attraction_slug));
  const slugs = [...ORDER.filter((slug) => seen.has(slug)), ...[...seen].filter((slug) => !ORDER.includes(slug))];
  return slugs
    .map((slug) => storyForAttraction(items, slug))
    .filter((item): item is Opportunity => item !== undefined);
}

export function storyHref(item: Opportunity): string {
  if (item.campaign_id) return `/campaigns/${item.campaign_id}`;
  if (item.classification === "gap" || item.classification === "watch") {
    return `/campaigns/new?opportunity=${encodeURIComponent(item.key)}`;
  }
  return "/opportunities";
}

export function storyFigure(item: Opportunity): { value: string; label: string } {
  if (item.classification === "hotspot") {
    return { value: String(item.saturation), label: "Saturation" };
  }
  return { value: String(item.score), label: "Score" };
}
