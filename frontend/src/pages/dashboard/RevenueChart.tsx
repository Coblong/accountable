import { Bar, CartesianGrid, Cell, ComposedChart, Line, Tooltip, XAxis, YAxis } from "recharts";
import type { Dashboard } from "../../api/types";
import { monthLabel, monthLongLabel } from "../../lib/dates";
import { formatMoney, formatMoneyShort } from "../../lib/money";

// The tokens' values: Recharts draws SVG attributes, which can't read CSS variables.
const INK = "#11111b";
const BAR = "#d9d5c8";
const LINE = "#ebe7dc";
const MUTED = "#57566a";

interface Point {
  month: string;
  label: string;
  revenue: number;
  average: number;
  deals: number;
  current: boolean;
}

function MonthTick({ x, y, payload, index, last }: { x?: number; y?: number; payload?: { value: string }; index?: number; last: number }) {
  return (
    <text x={x} y={(y ?? 0) + 14} textAnchor="middle" fontFamily="Poppins" fontSize={11} fill={index === last ? INK : MUTED} fontWeight={index === last ? 700 : 400}>
      {payload?.value}
    </text>
  );
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="chart-tip">
      <div className="tip-month">{monthLongLabel(point.month)}</div>
      <div className="tip-row">
        <span>Revenue won</span>
        <span className="figure">{formatMoney(point.revenue)}</span>
      </div>
      <div className="tip-row">
        <span>Deals won</span>
        <span className="figure">{point.deals}</span>
      </div>
      <div className="tip-row">
        <span>3-month average</span>
        <span className="figure">{formatMoney(point.average)}</span>
      </div>
    </div>
  );
}

/** DSH-3: revenue won each month as bars, with the 3-month average as a line. */
export function RevenueChart({ months }: { months: Dashboard["revenue_by_month"] }) {
  const data: Point[] = months.map((m, i) => ({
    month: m.month,
    label: monthLabel(m.month),
    revenue: m.revenue_pence,
    average: m.average_pence,
    deals: m.deals_won,
    current: i === months.length - 1,
  }));
  const last = data.length - 1;

  return (
    <section className="panel chart-panel" aria-labelledby="chart-title">
      <h2 className="panel-title" id="chart-title">
        Revenue won by month
        <span className="legend" aria-hidden="true">
          <span>
            <i className="sw" />
            Revenue won
          </span>
          <span>
            <i className="sw now" />
            This month
          </span>
          <span>
            <i className="ln" />
            3-month average
          </span>
        </span>
      </h2>
      <div className="chart-box" data-testid="revenue-chart">
        <div style={{ position: "absolute", inset: 0 }}>
          <ComposedChart responsive data={data} style={{ width: "100%", height: "100%" }} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={LINE} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: LINE }} interval={0} tick={<MonthTick last={last} />} />
            <YAxis
              tickFormatter={(v: number) => formatMoneyShort(v)}
              tickLine={false}
              axisLine={false}
              width={52}
              tick={{ fontFamily: "Agdasima", fontSize: 14, fill: MUTED }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f5f2e8" }} isAnimationActive={false} />
            <Bar dataKey="revenue" name="Revenue won" maxBarSize={26} radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {data.map((point) => (
                <Cell key={point.month} fill={point.current ? INK : BAR} />
              ))}
            </Bar>
            <Line
              dataKey="average"
              name="3-month average"
              type="linear"
              stroke={INK}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 4, fill: INK, stroke: INK }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </div>
      </div>
    </section>
  );
}
