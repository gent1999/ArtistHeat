'use client';

import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { FinanceAcquisition } from '@/lib/api';

// Mirrors TrafficChart.tsx's exact visual language (same gridlines, tick
// styling, tooltip, gradient-fill Area technique) instead of inventing a
// new chart style -- just with two series (revenue/expenses) using the
// site's existing positive/negative color convention (green-600/red-600,
// the same pair the dashboard's traffic-change badges already use).
//
// Acquisitions (buying a site/brand) are NOT a series: one large purchase
// would flatten every normal month. Each is drawn as a faded dashed vertical
// line with a hollow "ghost" point at the top of the plot, and the Y axis is
// scaled from revenue + operating expenses only. Hovering the month (or the
// ghost point) shows the real amount, date and description.

const ACQ_COLOR = '#737373'; // neutral-500, drawn faded

type Row = { month: string; label: string; revenue: number; expenses: number; acquisitions?: number };

const money = (n: number) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// Acquisition dates are plain YYYY-MM-DD: format in UTC so they never shift a day.
const ymdLabel = (ymd: string) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const acqText = (a: FinanceAcquisition) => `${money(a.amount)} · ${a.name}${a.vendor ? ` (${a.vendor})` : ''} · ${ymdLabel(a.date)}`;

function GhostPoint({ viewBox, items }: { viewBox?: { x?: number; y?: number }; items: FinanceAcquisition[] }) {
  if (viewBox?.x == null || viewBox?.y == null) return null;
  return (
    <g>
      {/* Just above the plot's top edge, so it never sits on a revenue/expense point. */}
      <circle cx={viewBox.x} cy={viewBox.y - 9} r={5} fill="#ffffff" stroke={ACQ_COLOR} strokeOpacity={0.7} strokeWidth={1.5} />
      <title>{items.map((a) => `Acquisition: ${acqText(a)}`).join('\n')}</title>
    </g>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  acquisitions,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  label?: string;
  acquisitions: FinanceAcquisition[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const acqs = acquisitions.filter((a) => a.month === row.month);
  return (
    <div style={{ border: '1px solid #e5e5e5', background: '#ffffff', padding: '8px 10px', fontSize: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 4 }}>{label}</p>
      <p style={{ color: '#16a34a' }}>Revenue : {money(row.revenue)}</p>
      <p style={{ color: '#DD0000' }}>Expenses : {money(row.expenses)}</p>
      {acqs.map((a) => (
        <p key={a.id} style={{ color: '#525252', marginTop: 4 }}>
          Acquisition : {money(a.amount)}
          <br />
          <span style={{ color: '#737373' }}>
            {a.name}
            {a.vendor ? ` (${a.vendor})` : ''} · {ymdLabel(a.date)}
          </span>
        </p>
      ))}
    </div>
  );
}

function LegendItem({ children, swatch }: { children: React.ReactNode; swatch: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {swatch}
      {children}
    </span>
  );
}

export function MonthlyFinanceChart({ data, acquisitions = [] }: { data: Row[]; acquisitions?: FinanceAcquisition[] }) {
  const byMonth = new Map<string, FinanceAcquisition[]>();
  for (const a of acquisitions) byMonth.set(a.month, [...(byMonth.get(a.month) ?? []), a]);
  const marked = data.filter((d) => byMonth.has(d.month));

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-[11px] text-neutral-500">
        <LegendItem swatch={<span className="h-2 w-2 bg-green-600" />}>Revenue</LegendItem>
        <LegendItem swatch={<span className="h-2 w-2 bg-red-600" />}>Expenses</LegendItem>
        <LegendItem
          swatch={
            <svg width="14" height="12" aria-hidden="true">
              <line x1="7" y1="5" x2="7" y2="12" stroke={ACQ_COLOR} strokeOpacity={0.6} strokeDasharray="2 2" />
              <circle cx="7" cy="4" r="3" fill="#ffffff" stroke={ACQ_COLOR} strokeOpacity={0.7} strokeWidth={1.25} />
            </svg>
          }
        >
          Acquisition
        </LegendItem>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 22, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="financeRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#16a34a" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="financeExpensesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#DD0000" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#DD0000" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e5e5e5" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#737373' }} axisLine={{ stroke: '#e5e5e5' }} tickLine={false} />
          {/* Scaled from revenue + operating expenses only; acquisitions never stretch it. */}
          <YAxis
            tick={{ fontSize: 11, fill: '#737373' }}
            axisLine={false}
            tickLine={false}
            width={52}
            tickFormatter={(v: number) => `$${v.toLocaleString('en-US')}`}
          />
          <Tooltip content={<ChartTooltip acquisitions={acquisitions} />} />
          {marked.map((d) => (
            <ReferenceLine
              key={d.month}
              x={d.label}
              stroke={ACQ_COLOR}
              strokeOpacity={0.45}
              strokeDasharray="4 4"
              label={<GhostPoint items={byMonth.get(d.month) ?? []} />}
            />
          ))}
          <Area type="monotone" dataKey="revenue" stroke="#16a34a" strokeWidth={2} fill="url(#financeRevenueFill)" dot={{ r: 3, fill: '#16a34a' }} />
          <Area type="monotone" dataKey="expenses" stroke="#DD0000" strokeWidth={2} fill="url(#financeExpensesFill)" dot={{ r: 3, fill: '#DD0000' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
