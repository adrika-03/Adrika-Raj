import { AttritionMetrics } from '../types/hr';

interface KpiStripProps {
  metrics: AttritionMetrics;
  baselineRate: number;
}

export function KpiStrip({ metrics, baselineRate }: KpiStripProps) {
  const rateDelta = Math.round((metrics.attritionRate - baselineRate) * 10) / 10;
  const tenureDelta =
    Math.round((metrics.avgLeaverTenure - metrics.avgStayerTenure) * 100) / 100;

  const rateStatus =
    metrics.attritionRate >= 30
      ? { label: 'Elevated', color: 'text-[#DC2626]' }
      : metrics.attritionRate >= 22
      ? { label: 'Watch', color: 'text-[#D97706]' }
      : { label: 'Contained', color: 'text-[#15803D]' };

  return (
    <section
      aria-label="Key attrition metrics"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* Card 1: Headcount */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Selected Headcount
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {metrics.headcount.toLocaleString()}
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
          <span>Active: {metrics.activeCount.toLocaleString()}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>Overtime: {metrics.overtimePct}%</span>
        </div>
      </div>

      {/* Card 2: Total Exits */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Total Exits (Apr 25 – Mar 26)
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {metrics.exits.toLocaleString()}
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
          <span>
            Voluntary: {metrics.voluntaryExits} ({metrics.voluntaryShare}%)
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>Invol.: {metrics.involuntaryExits}</span>
        </div>
      </div>

      {/* Card 3: Attrition Rate */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Attrition Rate</p>
            <span className={`text-xs font-semibold ${rateStatus.color}`}>
              {rateStatus.label}
            </span>
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {metrics.attritionRate.toFixed(1)}%
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
          <span>
            {rateDelta === 0
              ? 'Matches baseline'
              : `${rateDelta > 0 ? '+' : ''}${rateDelta.toFixed(1)} pp vs ${baselineRate.toFixed(1)}% overall`}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>Rating 4–5: {metrics.highPerformerRate}%</span>
        </div>
      </div>

      {/* Card 4: Avg Tenure of Leavers */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Avg. Tenure of Leavers
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {metrics.exits > 0 ? `${metrics.avgLeaverTenure.toFixed(2)} yrs` : '—'}
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
          <span>Stayers: {metrics.avgStayerTenure.toFixed(2)} yrs</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            {metrics.exits > 0
              ? `${tenureDelta >= 0 ? '+' : ''}${tenureDelta.toFixed(2)} yrs diff`
              : 'No exits'}
          </span>
        </div>
      </div>
    </section>
  );
}
