'use client';

/**
 * WoundSizeChart (mirrors the app's WoundSizeChart, full variant; Stitch
 * Progress tab look): wound area over time with Recharts.
 * - x is days since the first check (time-scaled), y starts at 0 with the
 *   app's "nice" steps (niceAxis).
 * - Runs measured the same way are drawn together: AI-outline runs solid with
 *   the chart-fill tint, box runs dashed and unfilled, with a dashed key. A
 *   dotted line marks where the method changes; the latest one is labelled.
 * - The newest point is bigger and its value is also written as text
 *   ("Latest: …"), so it isn't shown by size or colour alone. Value labels sit
 *   above points (Stitch) when there are few enough to stay readable.
 * - States: loading, empty ("No checks yet"), one check (with a note), many.
 * - Screen readers get a one-line summary and a hidden table of every point;
 *   the table's areas are exactly the shown areas (FR_HEA_01).
 * All points share one unit: pass the latest check's unit (chartPointsFor).
 */
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Skeleton } from '@/components/ui/Skeleton';
import { StateView } from '@/components/ui/StateView';
import { formatArea, formatDate, formatDayMonth, roundHalfAway, spokenArea } from '@/lib/format';
import type { ChartPoint } from '@/lib/measurement';
import { colors, typography } from '@/styles/tokens';

export interface WoundSizeChartProps {
  points: readonly ChartPoint[];
  /** cm² when true, px² otherwise (the latest check's unit). */
  calibrated: boolean;
  loading?: boolean;
}

export const DASHED_KEY = 'Dashed: approx., from the box the patient drew';
export const ONE_CHECK_NOTE = 'One check so far. The line appears after the next check.';
export const UNCALIBRATED_NOTE = 'Area in px² (no scale set)';
export const METHOD_CHANGE_LABEL = 'Measured differently from here';
/** Above this many points only the newest value is labelled on the chart. */
export const MAX_VALUE_LABELS = 8;

const DAY_MS = 24 * 60 * 60 * 1000;
const nb = (text: string) => text.replace(/ /g, ' ');

/** The app's niceAxis: a 1 / 2 / 2.5 / 5 × 10ⁿ step for ~4 intervals, top strictly above max. */
export function niceAxis(maxValue: number): { step: number; maxY: number; decimals: number } {
  if (maxValue <= 0) return { step: 1, maxY: 4, decimals: 0 };
  const raw = maxValue / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)!;
  const maxY = (Math.floor(maxValue / step) + 1) * step;
  const decimals = Math.abs(step - Math.round(step)) < 1e-9 ? 0 : 1;
  return { step, maxY, decimals };
}

/** Consecutive runs measured the same way (indexes into the sorted points). */
export function runsOf(points: readonly ChartPoint[]): number[][] {
  const runs: number[][] = [];
  points.forEach((p, i) => {
    if (i === 0 || p.approximate !== points[i - 1]!.approximate) runs.push([]);
    runs[runs.length - 1]!.push(i);
  });
  return runs;
}

const sortedOf = (points: readonly ChartPoint[]) =>
  [...points].sort((a, b) => a.date.getTime() - b.date.getTime());

const valueOf = (p: ChartPoint, calibrated: boolean) =>
  formatArea(p.value, { calibrated, approximate: p.approximate });

/** What screen readers hear instead of the drawing (the app's semanticsSummary). */
export function chartSummary(points: readonly ChartPoint[], calibrated: boolean): string {
  const shown = sortedOf(points);
  if (shown.length === 0) return 'Wound size chart, no checks yet';
  const spoken = (p: ChartPoint) => spokenArea(valueOf(p, calibrated));
  const first = shown[0]!;
  const last = shown[shown.length - 1]!;
  if (shown.length === 1)
    return `Wound size chart, 1 check, ${spoken(last)} on ${formatDayMonth(last.date)}`;
  const changes = shown.filter((p, i) => i > 0 && p.approximate !== shown[i - 1]!.approximate);
  const changeText =
    changes.length === 0
      ? ''
      : `, measured differently from ${changes.map((p) => formatDayMonth(p.date)).join(' and from ')}`;
  return (
    `Wound size chart, ${shown.length} checks, from ${spoken(first)} on ${formatDayMonth(first.date)} ` +
    `to ${spoken(last)} on ${formatDayMonth(last.date)}${changeText}`
  );
}

/** "Latest: 16.8 cm² · 20 Oct 2026", each part kept on one line. */
export const latestLine = (p: ChartPoint, calibrated: boolean) =>
  `Latest: ${nb(valueOf(p, calibrated))} · ${nb(formatDate(p.date))}`;

const numberLabel = (value: number, calibrated: boolean) =>
  calibrated ? roundHalfAway(value, 1).toFixed(1) : Math.round(value).toLocaleString('en-US');

type Row = { x: number; i: number } & Record<string, number>;

export interface MethodChange {
  /** Half-way between the two checks where the method changes (days). */
  x: number;
  /** Only the most recent change is labelled, so labels can't overlap. */
  labelled: boolean;
}

export interface ChartModel {
  /** Points sorted by date. */
  shown: ChartPoint[];
  origin: number;
  /** Days since the first check, per shown point (not indexes). */
  xs: number[];
  /** Runs measured the same way (indexes); never joined to each other. */
  runs: number[][];
  /** One row per point; only its own run's key (`r<k>`) holds the value. */
  rows: Row[];
  span: number;
  padX: number;
  minY: 0;
  axis: { step: number; maxY: number; decimals: number };
  yTicks: number[];
  xTicks: number[];
  changes: MethodChange[];
  /** Indexes whose value is written above the dot. */
  labelled: number[];
  anyBox: boolean;
}

/** Everything the chart draws, as plain data (tested without rendering). */
export function chartModel(points: readonly ChartPoint[]): ChartModel | null {
  const shown = sortedOf(points);
  if (shown.length === 0) return null;
  const origin = shown[0]!.date.getTime();
  const xs = shown.map((p) => (p.date.getTime() - origin) / DAY_MS);
  const runs = runsOf(shown);
  const lastIndex = shown.length - 1;
  const span = xs[lastIndex] || 1;
  const axis = niceAxis(Math.max(...shown.map((p) => p.value)));
  const rows = shown.map((p, i) => {
    const run = runs.findIndex((r) => r.includes(i));
    return { x: xs[i]!, i, [`r${run}`]: p.value } as Row;
  });
  const changeXs = shown.flatMap((p, i) =>
    i > 0 && p.approximate !== shown[i - 1]!.approximate ? [(xs[i - 1]! + xs[i]!) / 2] : [],
  );
  return {
    shown,
    origin,
    xs,
    runs,
    rows,
    span,
    padX: span * 0.05,
    minY: 0,
    axis,
    yTicks: Array.from({ length: Math.round(axis.maxY / axis.step) + 1 }, (_, k) => k * axis.step),
    xTicks: [...new Set(xs)],
    changes: changeXs.map((x, k) => ({ x, labelled: k === changeXs.length - 1 })),
    labelled: shown.length <= MAX_VALUE_LABELS ? shown.map((_, i) => i) : [lastIndex],
    anyBox: shown.some((p) => p.approximate),
  };
}

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: Row;
}

export function WoundSizeChart({ points, calibrated, loading = false }: WoundSizeChartProps) {
  if (loading) {
    return (
      <div role="status" aria-label="Loading wound size chart">
        <Skeleton shape="chart" className="h-chart" />
      </div>
    );
  }
  const model = chartModel(points);
  if (!model) {
    return (
      <StateView
        kind="empty"
        title="No checks yet"
        message="The chart starts with the patient's first check."
      />
    );
  }
  const { shown, origin, runs, rows, span, padX, axis, yTicks, xTicks, changes, labelled, anyBox } =
    model;
  const lastIndex = shown.length - 1;
  const latest = shown[lastIndex]!;
  const caption = typography['label-sm'].size;

  const dot = ({ cx, cy, payload }: DotProps) => {
    if (cx == null || cy == null || !payload) return <g />;
    const newest = payload.i === lastIndex;
    const p = shown[payload.i]!;
    return (
      <g key={`dot-${payload.i}`}>
        {newest && <circle cx={cx} cy={cy} r={10} fill={colors['chart-fill']} />}
        <circle
          cx={cx}
          cy={cy}
          r={newest ? 6.5 : 4}
          fill={newest ? colors.primary : colors.surface}
          stroke={newest ? colors.surface : colors.primary}
          strokeWidth={2}
        />
        {labelled.includes(payload.i) && (
          <text
            x={cx}
            y={cy - 12}
            textAnchor="middle"
            fontSize={caption}
            fontWeight={newest ? 700 : 600}
            fill={colors.primary}
          >
            {numberLabel(p.value, calibrated)}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-sm">
      <p className="text-body-md font-semibold text-heading">{latestLine(latest, calibrated)}</p>
      <p aria-hidden className="text-label-sm text-secondary">
        {calibrated ? 'cm²' : 'px²'}
      </p>
      <div role="img" aria-label={chartSummary(shown, calibrated)} className="h-chart w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 240 }}
        >
          <ComposedChart
            accessibilityLayer={false}
            data={rows}
            margin={{ top: 24, right: 16, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke={colors['chart-grid']} strokeDasharray="3 3" />
            <XAxis
              dataKey="x"
              type="number"
              domain={[-padX, span + padX]}
              ticks={xTicks}
              interval="preserveStartEnd"
              tickFormatter={(x: number) => formatDayMonth(new Date(origin + x * DAY_MS))}
              tick={{ fontSize: caption, fill: colors.secondary }}
              tickLine={false}
              axisLine={{ stroke: colors.border }}
            />
            <YAxis
              domain={[0, axis.maxY]}
              ticks={yTicks}
              tickFormatter={(v: number) =>
                v.toLocaleString('en-US', {
                  minimumFractionDigits: axis.decimals,
                  maximumFractionDigits: axis.decimals,
                })
              }
              tick={{ fontSize: caption, fill: colors.secondary }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            {changes.map(({ x, labelled: withLabel }, k) => (
              <ReferenceLine
                key={`change-${k}`}
                x={x}
                stroke={colors.secondary}
                strokeDasharray="2 3"
                label={
                  withLabel
                    ? {
                        value: METHOD_CHANGE_LABEL,
                        position: x > span / 2 ? 'insideTopRight' : 'insideTopLeft',
                        fontSize: caption,
                        fill: colors.secondary,
                      }
                    : undefined
                }
              />
            ))}
            {runs.map((run, k) => {
              const dashed = shown[run[0]!]!.approximate;
              const common = {
                dataKey: `r${k}`,
                type: 'linear' as const,
                stroke: colors.primary,
                strokeWidth: 2.5,
                dot,
                activeDot: false as const,
                isAnimationActive: false,
                connectNulls: false,
              };
              return dashed ? (
                <Line key={`run-${k}`} {...common} strokeDasharray="6 4" />
              ) : (
                <Area key={`run-${k}`} {...common} fill={colors['chart-fill']} fillOpacity={1} />
              );
            })}
            <Tooltip
              cursor={{ stroke: colors.border }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as Row | undefined;
                if (!active || !row) return null;
                const p = shown[row.i]!;
                return (
                  <div className="rounded-md bg-heading px-sm py-xs text-label-md text-on-primary">
                    <div>{formatDate(p.date)}</div>
                    <div>{valueOf(p, calibrated)}</div>
                  </div>
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {shown.length === 1 && <p className="text-body-sm text-secondary">{ONE_CHECK_NOTE}</p>}
      {!calibrated && <p className="text-body-sm text-secondary">{UNCALIBRATED_NOTE}</p>}
      {anyBox && (
        <p className="flex items-center gap-sm text-body-sm text-secondary">
          <svg aria-hidden width="24" height="2" className="shrink-0">
            <line
              x1="0"
              y1="1"
              x2="24"
              y2="1"
              stroke={colors.primary}
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          </svg>
          {DASHED_KEY}
        </p>
      )}
      <table className="sr-only">
        <caption>Wound size by check</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Area</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((p, i) => (
            <tr key={i}>
              <td>{formatDate(p.date)}</td>
              <td>{valueOf(p, calibrated)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
