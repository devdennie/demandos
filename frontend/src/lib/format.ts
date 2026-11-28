export function usd(value: number, digits = 0): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function roiLabel(value: number | null): string {
  if (value === null) return "—";
  const formatted = new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
    signDisplay: "exceptZero",
  }).format(value);
  return `${formatted}%`;
}

export function when(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function weightLabel(value: number): string {
  return `${Math.round(value * 100)}%`;
}

const CATEGORIES: Record<string, string> = {
  nature: "Nature",
  wildlife: "Wildlife",
  cruise: "River",
  heritage: "Heritage",
  culture: "Culture",
};

export function categoryLabel(category: string): string {
  return CATEGORIES[category] ?? category;
}

const CLASSES: Record<string, string> = {
  gap: "Growth gap",
  hotspot: "Hotspot",
  watch: "Watch",
  steady: "Steady",
};

export function classLabel(classification: string): string {
  return CLASSES[classification] ?? classification;
}

export function generatorLabel(mode: string): string {
  if (mode === "openai") return "OpenAI · gpt-4o-mini";
  if (mode === "anthropic") return "Anthropic";
  return "Template generator";
}
