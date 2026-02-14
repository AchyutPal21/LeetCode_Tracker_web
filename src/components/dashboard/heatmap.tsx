"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HeatmapEntry {
  date: string;
  count: number;
}

// Internal SVG coordinate constants — SVG stretches to fill container via viewBox
const CELL = 16;
const GAP = 3;
const STEP = CELL + GAP; // 19px per column/row in SVG units
const MONTH_GAP = 6;     // extra pixels before first week of each new month
const DAY_LABEL_W = 32;  // width reserved for Mon/Wed/Fri labels
const MONTH_LABEL_H = 20; // height reserved for month labels

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS = ["","Mon","","Wed","","Fri",""];

function getColor(count: number, darkMode = false): string {
  if (count <= 0) return darkMode ? "#1e2a23" : "#ebedf0";
  if (count === 1) return darkMode ? "#0e4429" : "#9be9a8";
  if (count === 2) return darkMode ? "#006d32" : "#40c463";
  if (count <= 4) return darkMode ? "#26a641" : "#30a14e";
  return darkMode ? "#39d353" : "#216e39";
}

export function Heatmap() {
  const [data, setData] = useState<HeatmapEntry[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);
  const [dark, setDark] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  useEffect(() => {
    fetch(`/api/dashboard/heatmap?year=${year}`)
      .then((r) => r.json())
      .then((d) => setData(d.data || []));
  }, [year]);

  const { weeks, weekXOffsets, monthLabels, totalCount, svgWidth } = useMemo(() => {
    const dataMap = new Map(data.map((d) => [d.date, d.count]));

    const jan1 = new Date(year, 0, 1);
    const startSunday = new Date(jan1);
    startSunday.setDate(jan1.getDate() - jan1.getDay());

    const dec31 = new Date(year, 11, 31);
    const endSaturday = new Date(dec31);
    endSaturday.setDate(dec31.getDate() + (6 - dec31.getDay()));

    const weeksArr: { date: string; count: number; inYear: boolean }[][] = [];
    const cur = new Date(startSunday);

    while (cur <= endSaturday) {
      const week: { date: string; count: number; inYear: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const iso = cur.toISOString().split("T")[0];
        week.push({ date: iso, count: dataMap.get(iso) ?? 0, inYear: cur.getFullYear() === year });
        cur.setDate(cur.getDate() + 1);
      }
      weeksArr.push(week);
    }

    // Determine which weeks start a new month (for gap insertion)
    const monthStartWeeks = new Set<number>();
    for (let m = 1; m < 12; m++) { // skip Jan (m=0), no gap before first month
      const firstOfMonth = new Date(year, m, 1).toISOString().split("T")[0];
      const wIdx = weeksArr.findIndex((w) => w.some((d) => d.date === firstOfMonth));
      if (wIdx >= 0) monthStartWeeks.add(wIdx);
    }

    // Compute x offset for each week (cumulative, adding MONTH_GAP at month boundaries)
    const xOffsets: number[] = [];
    let xCursor = 0;
    for (let i = 0; i < weeksArr.length; i++) {
      if (monthStartWeeks.has(i)) xCursor += MONTH_GAP;
      xOffsets.push(xCursor);
      xCursor += STEP;
    }
    const totalSvgWidth = DAY_LABEL_W + xCursor;

    const labels: { label: string; xOffset: number }[] = [];
    for (let m = 0; m < 12; m++) {
      const firstOfMonth = new Date(year, m, 1).toISOString().split("T")[0];
      const wIdx = weeksArr.findIndex((w) => w.some((d) => d.date === firstOfMonth));
      if (wIdx >= 0) labels.push({ label: MONTH_NAMES[m], xOffset: xOffsets[wIdx] });
    }

    const total = data.reduce((s, d) => s + d.count, 0);
    return { weeks: weeksArr, weekXOffsets: xOffsets, monthLabels: labels, totalCount: total, svgWidth: totalSvgWidth };
  }, [data, year]);

  // SVG uses fixed internal coordinate units; viewBox makes it fill 100% width
  const svgInternalW = svgWidth;
  const svgInternalH = MONTH_LABEL_H + 7 * STEP;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-medium">Submission Activity</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {totalCount} {totalCount === 1 ? "question" : "questions"} solved in {year}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setYear(year - 1)}
              className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-sm"
            >
              ‹
            </button>
            <span className="text-xs font-medium tabular-nums">{year}</span>
            <button
              onClick={() => setYear(year + 1)}
              disabled={year >= new Date().getFullYear()}
              className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-sm disabled:opacity-30"
            >
              ›
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-4">
        <div ref={containerRef} className="relative w-full">
          {/* SVG fills full width via viewBox — no horizontal scroll, no left-clustering */}
          <svg
            width="100%"
            viewBox={`0 0 ${svgInternalW} ${svgInternalH}`}
            preserveAspectRatio="none"
            style={{ display: "block" }}
          >
            {/* Month labels */}
            {monthLabels.map(({ label, xOffset }) => (
              <text
                key={label}
                x={DAY_LABEL_W + xOffset}
                y={MONTH_LABEL_H - 4}
                fontSize={10}
                fill="currentColor"
                className="fill-muted-foreground"
                style={{ opacity: 0.7 }}
              >
                {label}
              </text>
            ))}

            {/* Day-of-week labels */}
            {DAY_LABELS.map((label, i) =>
              label ? (
                <text
                  key={i}
                  x={DAY_LABEL_W - 4}
                  y={MONTH_LABEL_H + i * STEP + CELL - 2}
                  fontSize={9}
                  textAnchor="end"
                  fill="currentColor"
                  className="fill-muted-foreground"
                  style={{ opacity: 0.7 }}
                >
                  {label}
                </text>
              ) : null
            )}

            {/* Cells */}
            {weeks.map((week, wIdx) =>
              week.map((day, dIdx) => {
                const x = DAY_LABEL_W + weekXOffsets[wIdx];
                const y = MONTH_LABEL_H + dIdx * STEP;
                const color = day.inYear ? getColor(day.count, dark) : "transparent";
                return (
                  <rect
                    key={day.date}
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={2}
                    ry={2}
                    fill={color}
                    onMouseEnter={(e) => {
                      if (!day.inYear) return;
                      setTooltip({
                        text: day.count === 0
                          ? `No submissions on ${day.date}`
                          : `${day.count} ${day.count === 1 ? "question" : "questions"} on ${day.date}`,
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                    style={{ cursor: day.inYear && day.count > 0 ? "pointer" : "default" }}
                  />
                );
              })
            )}
          </svg>

          {/* Tooltip */}
          {tooltip && (
            <div
              className="fixed z-50 bg-popover text-popover-foreground border rounded px-2 py-1 text-xs shadow-md pointer-events-none"
              style={{
                left: Math.min(tooltip.x + 12, window.innerWidth - 180),
                top: tooltip.y > 48 ? tooltip.y - 34 : tooltip.y + 16,
              }}
            >
              {tooltip.text}
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-1.5 mt-2 justify-end text-xs text-muted-foreground">
            <span>Less</span>
            {[0, 1, 2, 3, 5].map((c) => (
              <div
                key={c}
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: getColor(c, dark) }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
