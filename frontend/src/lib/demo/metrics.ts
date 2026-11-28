import { roundHalfUp } from "./scoring";

export function roiPercent(spend: number, revenue: number): number | null {
  if (spend <= 0) return null;
  return roundHalfUp(((revenue - spend) / spend) * 100, 1);
}

/** Dollars of attributed revenue per dollar spent. */
export function roas(spend: number, revenue: number): number | null {
  if (spend <= 0) return null;
  return roundHalfUp(revenue / spend, 2);
}

const SHORT_NAMES: Record<string, string> = {
  "Devil's Pool, Livingstone Island": "Devil's Pool",
  "Victoria Falls rainforest walk": "Falls walk",
  "Mosi-oa-Tunya rhino walk": "Rhino walk",
  "Zambezi sunset cruise": "Sunset cruise",
  "Livingstone Museum": "Museum",
  "Mukuni Village visit": "Mukuni",
};

export function chartLabel(attractionName: string, periodLabel: string): string {
  const short = SHORT_NAMES[attractionName] ?? attractionName;
  const month = periodLabel.split(" ")[0]?.slice(0, 3) ?? "";
  return `${short} · ${month}`;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
