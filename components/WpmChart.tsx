"use client";

import { CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import type { TimelinePoint } from "@/lib/stats";
import { useThemeColors } from "./useThemeColors";

export function WpmChart({ timeline }: { timeline: TimelinePoint[] }) {
  const c = useThemeColors();
  const data = timeline.map((p) => ({
    second: p.second,
    wpm: Math.round(p.wpm),
    raw: Math.round(p.raw),
    errors: p.errors > 0 ? p.errors : null,
  }));
  return (
    <figure className="h-64 w-full" aria-label="Saniye saniye WPM grafiği">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
          <CartesianGrid stroke={c.sub} strokeOpacity={0.2} vertical={false} />
          <XAxis dataKey="second" stroke={c.sub} tick={{ fontSize: 12 }} unit="s" />
          <YAxis yAxisId="wpm" stroke={c.sub} tick={{ fontSize: 12 }} allowDecimals={false} />
          <YAxis yAxisId="err" orientation="right" stroke={c.err} tick={{ fontSize: 12 }} allowDecimals={false} width={30} />
          <Tooltip
            contentStyle={{ background: c.panel, border: "none", borderRadius: 8, color: c.fg }}
            labelFormatter={(s) => `${s}. saniye`}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line yAxisId="wpm" type="monotone" dataKey="raw" name="Ham" stroke={c.sub} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line yAxisId="wpm" type="monotone" dataKey="wpm" name="Net WPM" stroke={c.main} strokeWidth={3} dot={false} isAnimationActive={false} />
          <Scatter yAxisId="err" dataKey="errors" name="Hata" fill={c.err} shape="cross" isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </figure>
  );
}
