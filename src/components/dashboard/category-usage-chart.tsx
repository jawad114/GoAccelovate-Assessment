"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { CategoryUsage } from "@/lib/analytics/dashboard-query";

const config = {
  count: { label: "Times used", color: "var(--chart-1)" },
} satisfies ChartConfig;

/** Bar height plus the 2px gap between bars, in pixels. */
const rowHeight = 40;

/**
 * Horizontal bars, most used at the top. One series in one colour, so there is no legend;
 * exact numbers are in the tooltip and in the table below the chart.
 */
export function CategoryUsageChart({ data }: { data: CategoryUsage[] }) {
  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height: Math.max(160, data.length * rowHeight + 40) }}
    >
      <BarChart
        accessibilityLayer
        data={data}
        layout="vertical"
        margin={{ left: 4, right: 16, top: 4, bottom: 4 }}
        barCategoryGap={2}
      >
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey="category"
          width={150}
          tickLine={false}
          axisLine={false}
          interval={0}
          tick={{ fontSize: 12 }}
        />
        <ChartTooltip
          cursor={{ fillOpacity: 0.15 }}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Bar dataKey="count" fill="var(--color-count)" radius={[0, 4, 4, 0]} maxBarSize={28} />
      </BarChart>
    </ChartContainer>
  );
}
