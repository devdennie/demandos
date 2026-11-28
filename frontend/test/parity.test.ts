import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { buildTemplateCampaign, type CampaignContext, type CampaignDraft } from "../src/lib/demo/campaigns";
import { DemoError, handleDemoRequest } from "../src/lib/demo/handle";
import { memoryStore, resetDemoLedger } from "../src/lib/demo/ledger";
import { scoreSignal, type SignalInput } from "../src/lib/demo/scoring";
import type { CampaignDetail, OpportunitiesResponse, Overview, RoiResponse, SignalsResponse } from "../src/lib/types";

type Expected = {
  scores: Array<
    SignalInput & {
      input: SignalInput;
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
    }
  >;
  drafts: Array<{ context: CampaignContext; draft: CampaignDraft }>;
  ordered: Array<{ key: string; score: number; classification: string; saturation: number }>;
};

const fixturePath = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "expected.json");
const expected = JSON.parse(readFileSync(fixturePath, "utf8")) as Expected;

describe("parity with the Python backend", () => {
  it("scores every seeded signal the same way", () => {
    for (const row of expected.scores) {
      const result = scoreSignal(row.input);
      assert.equal(result.booking_rate, row.booking_rate);
      assert.equal(result.intent_gap, row.intent_gap);
      assert.equal(result.experience_gap, row.experience_gap);
      assert.equal(result.saturation, row.saturation);
      assert.equal(result.intent_contribution, row.intent_contribution);
      assert.equal(result.experience_contribution, row.experience_contribution);
      assert.equal(result.score_exact, row.score_exact);
      assert.equal(result.score, row.score);
      assert.equal(result.classification, row.classification);
      assert.equal(result.headline_reason, row.headline_reason);
      assert.deepEqual(result.reasons, row.reasons);
    }
  });

  it("pins Devil's Pool in October and the August walk", () => {
    const pool = scoreSignal({
      search_interest: 92,
      crowd_level: 28,
      weather_score: 95,
      bookings: 26,
      capacity: 140,
    });
    assert.equal(pool.score, 71);
    assert.equal(pool.search_interest, 92);
    assert.equal(pool.bookings, 26);
    assert.equal(pool.capacity, 140);
    assert.equal(pool.booking_rate, 19);
    assert.equal(pool.classification, "gap");

    const falls = scoreSignal({
      search_interest: 98,
      crowd_level: 93,
      weather_score: 86,
      bookings: 410,
      capacity: 420,
    });
    assert.equal(falls.classification, "hotspot");
    assert.equal(falls.saturation, 96);
  });

  it("writes the same template briefs", () => {
    for (const row of expected.drafts) {
      assert.deepEqual(buildTemplateCampaign(row.context), row.draft);
    }
    const october = expected.drafts.find(
      (row) => row.context.attraction_slug === "devils-pool" && row.context.month === 10,
    );
    assert.ok(october);
    assert.equal(october.draft.headline, "The pool is open. The queues are not.");
    assert.equal(october.draft.channel, "Google Search");
    assert.equal(october.draft.offer, "15% off weekday Devil's Pool departures in October.");
    assert.equal(october.draft.budget_usd, 700);
  });

  it("runs the October loop, then resets the ledger", async () => {
    const store = memoryStore();
    const board = await handleDemoRequest<OpportunitiesResponse>("/api/opportunities", undefined, store);
    assert.deepEqual(
      board.items.map((item) => ({
        key: item.key,
        score: item.score,
        classification: item.classification,
        saturation: item.saturation,
      })),
      expected.ordered,
    );
    assert.equal(board.items[0]?.score, 71);
    assert.equal(board.items[0]?.search_interest, 92);
    assert.equal(board.items[0]?.bookings, 26);
    assert.equal(board.items[0]?.capacity, 140);

    const signals = await handleDemoRequest<SignalsResponse>("/api/signals", undefined, store);
    const october = signals.signals.find(
      (signal) => signal.attraction_slug === "devils-pool" && signal.period_key === "2026-10",
    );
    assert.ok(october);
    assert.equal(october.search_interest, 92);
    assert.equal(october.bookings, 26);
    assert.equal(october.capacity, 140);

    const overview = await handleDemoRequest<Overview>("/api/overview", undefined, store);
    assert.equal(overview.top_gap?.key, "devils-pool--2026-10");
    assert.equal(overview.top_gap?.score, 71);
    assert.equal(overview.fullest_hotspot?.key, "victoria-falls--2026-08");
    assert.equal(overview.fullest_hotspot?.classification, "hotspot");

    await assert.rejects(
      () =>
        handleDemoRequest(
          "/api/campaigns",
          { method: "POST", body: JSON.stringify({ opportunity_key: "victoria-falls--2026-08" }) },
          store,
        ),
      (error: unknown) => {
        assert.ok(error instanceof DemoError);
        assert.equal(error.status, 400);
        assert.match(error.message, /hotspot/i);
        return true;
      },
    );

    const created = await handleDemoRequest<CampaignDetail & { created: boolean }>(
      "/api/campaigns",
      { method: "POST", body: JSON.stringify({ opportunity_key: "devils-pool--2026-10" }) },
      store,
    );
    assert.equal(created.created, true);
    assert.equal(created.headline, "The pool is open. The queues are not.");
    assert.equal(created.channel, "Google Search");
    assert.equal(created.offer, "15% off weekday Devil's Pool departures in October.");
    assert.equal(created.budget_usd, 700);
    assert.equal(created.status, "draft");

    const again = await handleDemoRequest<CampaignDetail & { created: boolean }>(
      "/api/campaigns",
      { method: "POST", body: JSON.stringify({ opportunity_key: "devils-pool--2026-10" }) },
      store,
    );
    assert.equal(again.created, false);
    assert.equal(again.id, created.id);

    await assert.rejects(
      () => handleDemoRequest(`/api/campaigns/${created.id}/bookings`, { method: "POST" }, store),
      (error: unknown) => {
        assert.ok(error instanceof DemoError);
        assert.equal(error.status, 400);
        return true;
      },
    );

    const launched = await handleDemoRequest<CampaignDetail>(
      `/api/campaigns/${created.id}/launch`,
      { method: "POST" },
      store,
    );
    assert.equal(launched.status, "launched");
    assert.equal(launched.spend_usd, 700);
    assert.equal(launched.roi_pct, -100);

    for (const party of [1, 2, 3]) {
      const booked = await handleDemoRequest<CampaignDetail>(
        `/api/campaigns/${created.id}/bookings`,
        { method: "POST" },
        store,
      );
      assert.equal(booked.booking_count, party);
      assert.equal(booked.bookings.at(-1)?.guest_label, `Simulated party ${party}`);
      assert.equal(booked.bookings.at(-1)?.amount_usd, 320);
      assert.equal(booked.bookings.at(-1)?.attribution, "last_click");
    }

    const roi = await handleDemoRequest<RoiResponse>("/api/roi", undefined, store);
    assert.equal(roi.campaigns.length, 1);
    assert.equal(roi.campaigns[0]?.chart_label, "Devil's Pool · Oct");
    assert.equal(roi.campaigns[0]?.spend, 700);
    assert.equal(roi.campaigns[0]?.revenue, 960);
    assert.equal(roi.campaigns[0]?.roi_pct, 37.1);
    assert.equal(roi.campaigns[0]?.roas, 1.37);
    assert.equal(roi.totals.roi_pct, 37.1);

    const still = await handleDemoRequest<SignalsResponse>("/api/signals", undefined, store);
    const pool = still.signals.find(
      (signal) => signal.attraction_slug === "devils-pool" && signal.period_key === "2026-10",
    );
    assert.equal(pool?.bookings, 26);
    assert.equal(pool?.capacity, 140);

    resetDemoLedger(store);
    const cleared = await handleDemoRequest<Overview>("/api/overview", undefined, store);
    assert.equal(cleared.counts.campaigns, 0);
    assert.equal(cleared.top_gap?.score, 71);
    assert.equal(cleared.roi.spend, 0);
  });
});
