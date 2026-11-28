import seed from "./seed.json";

export const INTENT_WEIGHT = seed.weights.intent_gap;
export const EXPERIENCE_WEIGHT = seed.weights.experience_gap;
export const GAP_THRESHOLD = seed.thresholds.gap;
export const WATCH_THRESHOLD = seed.thresholds.watch;
export const HOTSPOT_SATURATION = seed.thresholds.hotspot_saturation;
export const FORMULA = seed.formula;

export type SignalInput = {
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  bookings: number;
  capacity: number;
};

export type ScoreResult = {
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  bookings: number;
  capacity: number;
  booking_rate: number;
  intent_gap: number;
  experience_gap: number;
  saturation: number;
  intent_contribution: number;
  experience_contribution: number;
  score_exact: number;
  score: number;
  classification: string;
  headline_reason: string;
  reasons: string[];
};

/** Round half away from zero. Matches scoring.round_half_up. */
export function roundHalfUp(value: number, places = 0): number {
  if (places < 0) throw new Error("places must be >= 0");
  const factor = 10 ** places;
  const scaled = value * factor;
  const rounded = scaled >= 0 ? Math.floor(scaled + 0.5) : -Math.floor(-scaled + 0.5);
  if (places === 0) return rounded;
  return rounded / factor;
}

function unit(value: number): number {
  return Math.max(0, Math.min(100, roundHalfUp(value)));
}

function percent0(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function headline(input: {
  search: number;
  rate: number;
  weather: number;
  crowd: number;
  classification: string;
  intent: number;
  experience: number;
}): string {
  if (input.classification === "hotspot") {
    return "Bookings and crowds are already high. Further spend would feed a hotspot.";
  }
  if (input.intent >= input.experience && input.intent >= 20) {
    return `Search interest is ${input.search}, but only ${input.rate}% of capacity is booked.`;
  }
  if (input.experience >= 20) {
    return (
      `Conditions score ${input.weather} while crowds sit at ${input.crowd}. ` +
      "The visit is ready and under-used."
    );
  }
  if (input.classification === "watch") {
    return "A modest gap. Worth watching, not the first dollar.";
  }
  return "Demand and capacity are broadly in step.";
}

function reasons(input: {
  search: number;
  crowd: number;
  weather: number;
  bookings: number;
  capacity: number;
  rate: number;
  intent: number;
  experience: number;
  saturation: number;
  exact: number;
  score: number;
  classification: string;
}): string[] {
  let verdict: string;
  if (input.classification === "hotspot") {
    verdict =
      `Saturation ${input.saturation} is at or above ${HOTSPOT_SATURATION}, ` +
      "so this is a hotspot, not a growth target.";
  } else if (input.classification === "gap") {
    verdict =
      `The score clears the gap line of ${GAP_THRESHOLD}, and saturation is under ` +
      `${HOTSPOT_SATURATION}, so this is a growth gap.`;
  } else if (input.classification === "watch") {
    verdict =
      `The score sits between ${WATCH_THRESHOLD} and ${GAP_THRESHOLD - 1}, ` +
      "so this is a watch, not a priority gap.";
  } else {
    verdict = `The score is under ${WATCH_THRESHOLD}, so demand and capacity are broadly in step.`;
  }

  return [
    `Intent gap is ${input.intent}: search interest ${input.search} minus booking rate ${input.rate} (${input.bookings} bookings of capacity ${input.capacity}).`,
    `Experience gap is ${input.experience}: weather suitability ${input.weather} minus crowd level ${input.crowd}.`,
    `Score is ${input.score}: ${percent0(INTENT_WEIGHT)} of the intent gap plus ${percent0(EXPERIENCE_WEIGHT)} of the experience gap (${roundHalfUp(input.exact, 1).toFixed(1)} before rounding).`,
    `Saturation is ${input.saturation}: the average of crowd level ${input.crowd} and booking rate ${input.rate}.`,
    verdict,
  ];
}

export function scoreSignal(signal: SignalInput): ScoreResult {
  const search = unit(signal.search_interest);
  const crowd = unit(signal.crowd_level);
  const weather = unit(signal.weather_score);
  const bookings = Math.max(0, Math.trunc(signal.bookings));
  const capacity = Math.max(0, Math.trunc(signal.capacity));
  const rate = capacity === 0 ? 0 : unit((bookings / capacity) * 100);
  const intent = unit(search - rate);
  const experience = unit(weather - crowd);
  const saturation = unit((crowd + rate) / 2);
  const intentContribution = INTENT_WEIGHT * intent;
  const experienceContribution = EXPERIENCE_WEIGHT * experience;
  const exact = intentContribution + experienceContribution;
  const score = Math.max(0, Math.min(100, roundHalfUp(exact)));

  let classification: string;
  if (saturation >= HOTSPOT_SATURATION) classification = "hotspot";
  else if (score >= GAP_THRESHOLD) classification = "gap";
  else if (score >= WATCH_THRESHOLD) classification = "watch";
  else classification = "steady";

  const headlineReason = headline({
    search,
    rate,
    weather,
    crowd,
    classification,
    intent,
    experience,
  });

  return {
    search_interest: search,
    crowd_level: crowd,
    weather_score: weather,
    bookings,
    capacity,
    booking_rate: rate,
    intent_gap: intent,
    experience_gap: experience,
    saturation,
    intent_contribution: roundHalfUp(intentContribution, 1),
    experience_contribution: roundHalfUp(experienceContribution, 1),
    score_exact: roundHalfUp(exact, 1),
    score,
    classification,
    headline_reason: headlineReason,
    reasons: reasons({
      search,
      crowd,
      weather,
      bookings,
      capacity,
      rate,
      intent,
      experience,
      saturation,
      exact,
      score,
      classification,
    }),
  };
}
