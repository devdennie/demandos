"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";

import { roiLabel, usd } from "@/lib/format";

export type RoiPoint = {
  chart_label: string;
  name: string;
  spend: number;
  revenue: number;
  roi_pct: number | null;
  bookings: number;
};

function readPoint(payload: TooltipContentProps["payload"]): RoiPoint | null {
  const raw = payload[0]?.payload;
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.spend !== "number" || typeof record.revenue !== "number") return null;
  return {
    chart_label: typeof record.chart_label === "string" ? record.chart_label : "",
    name: typeof record.name === "string" ? record.name : "",
    spend: record.spend,
    revenue: record.revenue,
    roi_pct: typeof record.roi_pct === "number" ? record.roi_pct : null,
    bookings: typeof record.bookings === "number" ? record.bookings : 0,
  };
}

function RoiTooltip({ active, payload }: TooltipContentProps) {
  if (!active) return null;
  const point = readPoint(payload);
  if (!point) return null;
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm shadow-sm">
      <p className="font-medium">{point.name}</p>
      <p className="mt-1 text-[var(--muted)]">Spend {usd(point.spend)}</p>
      <p className="text-[var(--muted)]">Attributed revenue {usd(point.revenue)}</p>
      <p className="mt-1 font-medium">ROI {roiLabel(point.roi_pct)}</p>
      <p className="text-[var(--faint)]">
        {point.bookings} attributed {point.bookings === 1 ? "booking" : "bookings"} · last-click
      </p>
    </div>
  );
}

/** The only chart in DemandOS: spend against attributed revenue, with ROI in the tooltip. */
export function RoiChart({ points }: { points: RoiPoint[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} barGap={8} barCategoryGap="32%">
          <CartesianGrid vertical={false} stroke="#e6d9c6" />
          <XAxis
            dataKey="chart_label"
            tick={{ fill: "#3e5147", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#3e5147", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip content={RoiTooltip} cursor={{ fill: "rgba(18, 36, 28, 0.04)" }} />
          <Legend />
          <Bar dataKey="spend" name="Spend" fill="#12241c" radius={[4, 4, 0, 0]} maxBarSize={48} />
          <Bar
            dataKey="revenue"
            name="Attributed revenue"
            fill="#0f6b45"
            radius={[4, 4, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
