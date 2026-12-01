import { useState } from 'react';
import { AttritionMetrics, CohortStat, FactorPoint } from '../types/hr';

interface ChartsGridProps {
  metrics: AttritionMetrics;
}

type SegmentTab = 'department' | 'jobLevel' | 'location';
type FactorTab = 'drivers' | 'compensation' | 'tenure' | 'performance';

export function ChartsGrid({ metrics }: ChartsGridProps) {
  const [segmentTab, setSegmentTab] = useState<SegmentTab>('department');
  const [hoveredSegment, setHoveredSegment] = useState<CohortStat | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredReason, setHoveredReason] = useState<string | null>(null);
  const [factorTab, setFactorTab] = useState<FactorTab>('drivers');

  // Chart 1 data
  const segmentData =
    segmentTab === 'department'
      ? metrics.byDepartment
      : segmentTab === 'jobLevel'
      ? metrics.byJobLevel
      : metrics.byLocation;

  const maxSegmentRate = Math.max(
    45,
    ...segmentData.map((d) => Math.ceil(d.rate / 10) * 10)
  );
  const topSeg = segmentData[0];
  const lowSeg = segmentData[segmentData.length - 1];

  // Chart 2: Monthly line/area trend SVG dimensions
  const trendData = metrics.monthlyTrend;
  const maxMonthly = Math.max(10, ...trendData.map((m) => m.totalExits));
  const chartW = 540;
  const chartH = 210;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const getX = (idx: number) =>
    trendData.length <= 1
      ? padL + innerW / 2
      : padL + (idx / (trendData.length - 1)) * innerW;

  const getY = (val: number) =>
    padT + innerH - (val / maxMonthly) * innerH;

  const totalLinePath = trendData
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.totalExits).toFixed(1)}`)
    .join(' ');

  const voluntaryLinePath = trendData
    .map(
      (pt, i) =>
        `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.voluntaryExits).toFixed(1)}`
    )
    .join(' ');

  const totalAreaPath =
    trendData.length > 0
      ? `${totalLinePath} L ${getX(trendData.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const peakMonth = [...trendData].sort((a, b) => b.totalExits - a.totalExits)[0];
  const lowMonth = [...trendData].sort((a, b) => a.totalExits - b.totalExits)[0];

  // Chart 3: Donut geometry for Voluntary vs Involuntary
  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const volFraction = metrics.exits > 0 ? metrics.voluntaryExits / metrics.exits : 0;
  const volStroke = volFraction * donutCircumference;
  const involStroke = donutCircumference - volStroke;
  const topReason = metrics.exitReasons[0];
  const secondReason = metrics.exitReasons[1];

  // Chart 4: Factor comparison datasets
  const getFactorGroups = (): { title: string; points: FactorPoint[] }[] => {
    if (factorTab === 'drivers') {
      return [
        { title: 'Overtime', points: metrics.factorComparisons.overtime },
        { title: 'Job Satisfaction', points: metrics.factorComparisons.satisfaction },
        { title: 'Manager Rating', points: metrics.factorComparisons.manager },
      ];
    }
    if (factorTab === 'compensation') {
      return [
        { title: 'Annual CTC Band', points: metrics.factorComparisons.ctc },
        { title: 'Years Since Promotion', points: metrics.factorComparisons.promoGap },
      ];
    }
    if (factorTab === 'tenure') {
      return [
        { title: 'Employee Tenure Cohort', points: metrics.factorComparisons.tenure },
      ];
    }
    return [
      { title: 'Performance Rating Tier', points: metrics.factorComparisons.performance },
    ];
  };

  const factorGroups = getFactorGroups();
  const maxFactorRate = Math.max(
    45,
    ...factorGroups.flatMap((g) => g.points.map((p) => Math.ceil(p.rate / 10) * 10))
  );

  const factorTakeaway = (() => {
    if (factorTab === 'drivers') {
      return `Overtime (${metrics.overtimeAttritionRate}% vs ${metrics.nonOvertimeAttritionRate}%), low satisfaction (${metrics.lowSatAttritionRate}%), and low manager ratings (${metrics.lowMgrAttritionRate}%) show the widest attrition gaps.`;
    }
    if (factorTab === 'compensation') {
      const lowCtc = metrics.factorComparisons.ctc[0];
      const highCtc = metrics.factorComparisons.ctc[metrics.factorComparisons.ctc.length - 1];
      const stale = metrics.factorComparisons.promoGap[2];
      return `Lower pay bands (${lowCtc?.cohort}: ${lowCtc?.rate ?? 0}% vs ${highCtc?.cohort}: ${highCtc?.rate ?? 0}%) and ${stale?.cohort} promotion gaps (${stale?.rate ?? 0}%) align with elevated attrition.`;
    }
    if (factorTab === 'tenure') {
      const t0 = metrics.factorComparisons.tenure[0];
      const t2 = metrics.factorComparisons.tenure[2];
      const t3 = metrics.factorComparisons.tenure[3];
      return `Attrition follows a U-curve: highest in year 1 (${t0?.rate ?? 0}%), dipping at 2–5 yrs (${t2?.rate ?? 0}%), and rising at 5+ yrs (${t3?.rate ?? 0}%).`;
    }
    return `Strong performers (Rating 4–5) exit at ${metrics.highPerformerRate}% (${metrics.highPerformerExits}/${metrics.highPerformerCount}), led by "${metrics.highPerformerTopReason}".`;
  })();

  return (
    <section
      id="visual-analysis"
      aria-label="Interactive attrition charts"
      className="grid grid-cols-1 xl:grid-cols-2 gap-6"
    >
      {/* CHART 1: Horizontal Ranked Bar Chart */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Where Attrition Concentrates (Horizontal Bar)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Attrition rate (%) vs dashed selection average ({metrics.attritionRate}%)
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Segment dimension"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: 'department', label: 'Department' },
                  { id: 'jobLevel', label: 'Job Level' },
                  { id: 'location', label: 'Location' },
                ] as { id: SegmentTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={segmentTab === tab.id}
                  onClick={() => {
                    setSegmentTab(tab.id);
                    setHoveredSegment(null);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    segmentTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {segmentData.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No records available for the active filter selection.
            </div>
          ) : (
            <div className="mt-5 relative space-y-3">
              {/* Vertical dashed benchmark reference */}
              <div className="relative space-y-2.5">
                {segmentData.map((row) => {
                  const widthPct = Math.min(100, (row.rate / maxSegmentRate) * 100);
                  const benchPct = Math.min(
                    100,
                    (metrics.attritionRate / maxSegmentRate) * 100
                  );
                  const barColor =
                    row.rate >= 30
                      ? 'bg-[#DC2626]'
                      : row.rate >= metrics.attritionRate
                      ? 'bg-[#1D4ED8]'
                      : 'bg-slate-400';

                  return (
                    <div
                      key={row.name}
                      onMouseEnter={() => setHoveredSegment(row)}
                      onMouseLeave={() => setHoveredSegment(null)}
                      className="group grid grid-cols-12 items-center gap-3 py-1 rounded-md hover:bg-slate-50 transition-colors px-1.5 -mx-1.5"
                    >
                      <div className="col-span-4 sm:col-span-4 text-xs font-medium text-slate-800 truncate">
                        {row.name}
                      </div>
                      <div className="col-span-5 sm:col-span-5 relative h-5 bg-slate-100 rounded-sm overflow-hidden">
                        <div
                          className={`h-full ${barColor} rounded-sm transition-all duration-300`}
                          style={{ width: `${widthPct}%` }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute top-0 bottom-0 w-px border-l border-dashed border-slate-700/70"
                          style={{ left: `${benchPct}%` }}
                        />
                      </div>
                      <div className="col-span-3 text-right font-mono text-xs tabular-nums text-slate-800">
                        <span className="font-semibold">{row.rate.toFixed(1)}%</span>
                        <span className="ml-1.5 text-slate-500 hidden sm:inline">
                          ({row.exits}/{row.total})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Hover detail strip */}
              <div className="min-h-[24px] pt-1 text-xs text-slate-600 tabular-nums">
                {hoveredSegment ? (
                  <span>
                    <strong className="text-slate-900">{hoveredSegment.name}:</strong>{' '}
                    {hoveredSegment.exits} exits of {hoveredSegment.total} staff ({hoveredSegment.voluntaryExits} voluntary) · Overtime {hoveredSegment.overtimePct}% · Avg CTC ₹{hoveredSegment.avgCtc}L
                  </span>
                ) : (
                  <span className="text-slate-400">
                    Hover any bar for segment headcount, voluntary share, overtime, and pay details.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <strong className="text-slate-900">Takeaway:</strong>{' '}
          {topSeg && lowSeg && segmentData.length > 1
            ? `${topSeg.name} (${topSeg.rate}%) experiences ${(topSeg.rate - lowSeg.rate).toFixed(1)} pp higher attrition than ${lowSeg.name} (${lowSeg.rate}%).`
            : `${topSeg?.name ?? 'Selection'} records ${topSeg?.rate ?? 0}% attrition across ${topSeg?.total ?? 0} employees.`}
        </p>
      </article>

      {/* CHART 2: Monthly Exit Trajectory (Line & Area Chart) */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Exit Trajectory (Line &amp; Area Trend)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Total exits vs voluntary exits from April 2025 to March 2026
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" />
                Total Exits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#0D9488] inline-block" />
                Voluntary
              </span>
            </div>
          </div>

          {trendData.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No exit dates recorded in the current filter selection.
            </div>
          ) : (
            <div className="mt-4">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-52 overflow-visible"
                role="img"
                aria-label="Monthly exits trend line chart"
              >
                <defs>
                  <linearGradient id="exitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                  const yVal = Math.round(maxMonthly * frac);
                  const yPos = getY(yVal);
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        y1={yPos}
                        x2={chartW - padR}
                        y2={yPos}
                        stroke="#E2E8F0"
                        strokeDasharray={idx === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padL - 8}
                        y={yPos + 3.5}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px] font-mono"
                      >
                        {yVal}
                      </text>
                    </g>
                  );
                })}

                {/* Area & Lines */}
                <path d={totalAreaPath} fill="url(#exitAreaGrad)" />
                <path
                  d={totalLinePath}
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="2.25"
                  strokeLinejoin="round"
                />
                <path
                  d={voluntaryLinePath}
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  strokeLinejoin="round"
                />

                {/* Interactive data points & X labels */}
                {trendData.map((pt, i) => {
                  const cx = getX(i);
                  const cyTotal = getY(pt.totalExits);
                  const cyVol = getY(pt.voluntaryExits);
                  const isHovered = hoveredMonthIdx === i;

                  return (
                    <g
                      key={pt.key}
                      onMouseEnter={() => setHoveredMonthIdx(i)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                      className="cursor-pointer"
                    >
                      {isHovered && (
                        <line
                          x1={cx}
                          y1={padT}
                          x2={cx}
                          y2={padT + innerH}
                          stroke="#94A3B8"
                          strokeDasharray="2 2"
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cyTotal}
                        r={isHovered ? 5 : 3.5}
                        fill="#1D4ED8"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={cx}
                        cy={cyVol}
                        r={isHovered ? 4 : 2.8}
                        fill="#0D9488"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      {/* Invisible wider hit zone */}
                      <rect
                        x={cx - 14}
                        y={padT}
                        width={28}
                        height={innerH + padB}
                        fill="transparent"
                      />
                      {(i % 2 === 0 || trendData.length <= 7 || isHovered) && (
                        <text
                          x={cx}
                          y={chartH - 10}
                          textAnchor="middle"
                          className={`text-[10px] font-mono ${
                            isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                          }`}
                        >
                          {pt.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Hover status readout */}
              <div className="min-h-[24px] pt-1 text-xs text-slate-600 tabular-nums">
                {hoveredMonthIdx !== null && trendData[hoveredMonthIdx] ? (
                  <span>
                    <strong className="text-slate-900">
                      {trendData[hoveredMonthIdx].label}:
                    </strong>{' '}
                    {trendData[hoveredMonthIdx].totalExits} total exits (
                    {trendData[hoveredMonthIdx].voluntaryExits} voluntary ·{' '}
                    {trendData[hoveredMonthIdx].involuntaryExits} involuntary ·{' '}
                    {trendData[hoveredMonthIdx].highPerformerExits} strong performers)
                  </span>
                ) : (
                  <span className="text-slate-400">
                    Hover any month point for voluntary, involuntary, and strong-performer exit counts.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <strong className="text-slate-900">Takeaway:</strong>{' '}
          {peakMonth && lowMonth
            ? `Exits peaked in ${peakMonth.label} (${peakMonth.totalExits} exits, ${peakMonth.voluntaryExits} voluntary) vs ${lowMonth.label} (${lowMonth.totalExits} exits).`
            : 'Monthly exit trend updates dynamically with active filters.'}
        </p>
      </article>

      {/* CHART 3: Donut + Stacked Exit Reasons Breakdown */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Why Employees Leave (Donut &amp; Stacked Reasons)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Voluntary vs involuntary split and exit-reason share across {metrics.exits} exits
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8] inline-block" />
                Voluntary
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706] inline-block" />
                Involuntary
              </span>
            </div>
          </div>

          {metrics.exits === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No exit records exist in the active selection.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              {/* Donut Visual */}
              <div className="sm:col-span-4 flex flex-col items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-32 h-32">
                  <g transform="rotate(-90 60 60)">
                    <circle
                      cx="60"
                      cy="60"
                      r={donutRadius}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="16"
                      strokeDasharray={`${involStroke} ${donutCircumference}`}
                      strokeDashoffset={-volStroke}
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r={donutRadius}
                      fill="none"
                      stroke="#1D4ED8"
                      strokeWidth="16"
                      strokeDasharray={`${volStroke} ${donutCircumference}`}
                    />
                  </g>
                  <text
                    x="60"
                    y="57"
                    textAnchor="middle"
                    className="fill-slate-900 text-lg font-semibold font-mono"
                  >
                    {metrics.voluntaryShare}%
                  </text>
                  <text
                    x="60"
                    y="72"
                    textAnchor="middle"
                    className="fill-slate-500 text-[9px]"
                  >
                    Voluntary
                  </text>
                </svg>
                <div className="mt-2 text-center text-xs text-slate-600 tabular-nums">
                  {metrics.voluntaryExits} Vol · {metrics.involuntaryExits} Invol
                </div>
              </div>

              {/* Stacked Horizontal Bars for Exit Reasons */}
              <div className="sm:col-span-8 space-y-2.5">
                {metrics.exitReasons.map((r) => {
                  const maxReasonCount = Math.max(
                    1,
                    ...metrics.exitReasons.map((x) => x.count)
                  );
                  const volW = (r.voluntaryCount / maxReasonCount) * 100;
                  const involW = (r.involuntaryCount / maxReasonCount) * 100;
                  const isActive = hoveredReason === r.reason;

                  return (
                    <div
                      key={r.reason}
                      onMouseEnter={() => setHoveredReason(r.reason)}
                      onMouseLeave={() => setHoveredReason(null)}
                      className={`rounded-md p-1 -m-1 transition-colors ${
                        isActive ? 'bg-slate-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-slate-800 truncate pr-2">
                          {r.reason}
                        </span>
                        <span className="font-mono tabular-nums text-slate-700 shrink-0">
                          {r.count} ({r.sharePct}%)
                          {r.highPerformerCount > 0 && (
                            <span className="text-slate-400 ml-1.5">
                              · {r.highPerformerCount} R4–5
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-3 w-full bg-slate-100 rounded-sm overflow-hidden flex">
                        {r.voluntaryCount > 0 && (
                          <div
                            className="h-full bg-[#1D4ED8] transition-all duration-300"
                            style={{ width: `${volW}%` }}
                          />
                        )}
                        {r.involuntaryCount > 0 && (
                          <div
                            className="h-full bg-[#D97706] transition-all duration-300"
                            style={{ width: `${involW}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <strong className="text-slate-900">Takeaway:</strong>{' '}
          {topReason
            ? `${metrics.voluntaryShare}% of exits are voluntary, led by "${topReason.reason}" (${topReason.count} exits, ${topReason.sharePct}%)${secondReason ? ` and "${secondReason.reason}" (${secondReason.count} exits)` : ''}.`
            : 'No exit reasons recorded for the current selection.'}
        </p>
      </article>

      {/* CHART 4: Multi-Factor Association Comparison Chart */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Workforce Factor Associations (Cohort Rate Matrix)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Attrition rate (%) across operational, pay, tenure &amp; performance cohorts
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Factor category"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: 'drivers', label: 'Workload & Mgr' },
                  { id: 'compensation', label: 'Pay & Promo' },
                  { id: 'tenure', label: 'Tenure' },
                  { id: 'performance', label: 'Performers' },
                ] as { id: FactorTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={factorTab === tab.id}
                  onClick={() => setFactorTab(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    factorTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-5">
            {factorGroups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  {group.title}
                </p>
                <div className="space-y-2">
                  {group.points.map((pt) => {
                    const widthPct = Math.min(100, (pt.rate / maxFactorRate) * 100);
                    const isElevated = pt.rate >= metrics.attritionRate + 4;
                    const barColor = isElevated
                      ? 'bg-[#DC2626]'
                      : pt.rate <= metrics.attritionRate - 4
                      ? 'bg-[#15803D]'
                      : 'bg-[#1D4ED8]';

                    return (
                      <div
                        key={pt.cohort}
                        className="grid grid-cols-12 items-center gap-3"
                      >
                        <div className="col-span-4 text-xs text-slate-700 truncate">
                          {pt.cohort}
                        </div>
                        <div className="col-span-5 h-4 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className={`h-full ${barColor} rounded-sm transition-all duration-300`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <div className="col-span-3 text-right font-mono text-xs tabular-nums text-slate-800">
                          <span className="font-semibold">{pt.rate.toFixed(1)}%</span>
                          <span className="ml-1 text-slate-400 hidden sm:inline">
                            (n={pt.total})
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <strong className="text-slate-900">Takeaway:</strong> {factorTakeaway}
        </p>
      </article>
    </section>
  );
}
