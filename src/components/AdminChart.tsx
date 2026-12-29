"use client";

import type { DailyMetric } from "@/lib/types";
import { formatMoney } from "@/lib/seed-data";

interface AdminChartProps {
  data: DailyMetric[];
}

export function AdminChart({ data }: AdminChartProps) {
  const width = 760;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 32, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxRev = Math.max(...data.map((d) => d.revenue), 1000);
  const yMax = Math.ceil(maxRev / 1000) * 1000;
  const peakIndex = data.reduce((best, cur, i) => (cur.revenue > data[best].revenue ? i : best), 0);

  const points = data.map((d, i) => {
    const x = pad.left + (i / Math.max(data.length - 1, 1)) * plotW;
    const y = pad.top + plotH - (d.revenue / yMax) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    pad.top + plotH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const yTicks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full min-w-[560px]"
        role="img"
        aria-label="14-day revenue trend"
      >
        {yTicks.map((tick) => {
          const y = pad.top + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#D9E0EA"
                strokeWidth="1"
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#68758A"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                ${Math.round(tick / 1000)}k
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="#071A4A" opacity="0.06" />
        <path d={linePath} fill="none" stroke="#071A4A" strokeWidth="2" strokeLinejoin="miter" />

        {points.map((p, i) => {
          const isPeak = i === peakIndex;
          return (
            <g key={p.date}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isPeak ? 5 : 3}
                fill={isPeak ? "#D60A1E" : "#FFFFFF"}
                stroke={isPeak ? "#D60A1E" : "#071A4A"}
                strokeWidth="2"
              />
              {isPeak && (
                <text
                  x={p.x}
                  y={p.y - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill="#D60A1E"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {formatMoney(p.revenue)}
                </text>
              )}
              {(i % 2 === 0 || i === points.length - 1) && (
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#68758A"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {p.date}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
