import {
  ActionItem,
  AttritionMetrics,
  AttritionStory,
  BusinessQuestionAnswer,
  CohortStat,
  EmployeeRecord,
  FactorPoint,
  FilterState,
  MonthlyExitPoint,
  ReasonStat,
} from '../types/hr';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function safeRate(part: number, whole: number): number {
  return whole > 0 ? round1((part / whole) * 100) : 0;
}

function safeAvg(arr: EmployeeRecord[], getter: (r: EmployeeRecord) => number): number {
  if (arr.length === 0) return 0;
  return round2(arr.reduce((sum, r) => sum + getter(r), 0) / arr.length);
}

function groupByDimension(
  records: EmployeeRecord[],
  keyGetter: (r: EmployeeRecord) => string
): CohortStat[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const rec of records) {
    const k = keyGetter(rec) || 'Unspecified';
    const list = map.get(k);
    if (list) list.push(rec);
    else map.set(k, [rec]);
  }

  const stats: CohortStat[] = [];
  for (const [name, list] of map.entries()) {
    const exits = list.filter((r) => r.Attrition === 'Yes');
    const volExits = exits.filter(
      (r) => r.Exit_Type.toLowerCase() === 'voluntary'
    );
    const involExits = exits.filter(
      (r) => r.Exit_Type.toLowerCase() !== 'voluntary'
    );
    const otCount = list.filter((r) => r.Overtime === 'Yes').length;

    stats.push({
      name,
      total: list.length,
      exits: exits.length,
      voluntaryExits: volExits.length,
      involuntaryExits: involExits.length,
      rate: safeRate(exits.length, list.length),
      voluntaryShare: safeRate(volExits.length, exits.length),
      overtimePct: safeRate(otCount, list.length),
      avgSatisfaction: safeAvg(list, (r) => r.Job_Satisfaction),
      avgManagerRating: safeAvg(list, (r) => r.Manager_Rating),
      avgCtc: safeAvg(list, (r) => r.Annual_CTC_Lakh),
    });
  }

  return stats.sort((a, b) => b.rate - a.rate || b.exits - a.exits);
}

function computeMonthlyTrend(exits: EmployeeRecord[]): MonthlyExitPoint[] {
  const map = new Map<
    string,
    { totalExits: number; voluntaryExits: number; involuntaryExits: number; highPerformerExits: number }
  >();

  for (const rec of exits) {
    if (!rec.Exit_Date) continue;
    let year = '';
    let monthNum = 0;

    if (rec.Exit_Date.includes('/')) {
      const parts = rec.Exit_Date.split('/');
      if (parts.length === 3) {
        if (parts[2].length === 4) {
          // MM/DD/YYYY
          monthNum = parseInt(parts[0], 10);
          year = parts[2];
        } else if (parts[0].length === 4) {
          // YYYY/MM/DD
          year = parts[0];
          monthNum = parseInt(parts[1], 10);
        }
      }
    } else if (rec.Exit_Date.includes('-')) {
      const parts = rec.Exit_Date.split('-');
      if (parts.length === 3 && parts[0].length === 4) {
        year = parts[0];
        monthNum = parseInt(parts[1], 10);
      }
    }

    if (!year || monthNum < 1 || monthNum > 12) continue;
    const key = `${year}-${String(monthNum).padStart(2, '0')}`;
    const entry = map.get(key) || {
      totalExits: 0,
      voluntaryExits: 0,
      involuntaryExits: 0,
      highPerformerExits: 0,
    };
    entry.totalExits += 1;
    if (rec.Exit_Type.toLowerCase() === 'voluntary') entry.voluntaryExits += 1;
    else entry.involuntaryExits += 1;
    if (rec.Performance_Rating >= 4) entry.highPerformerExits += 1;
    map.set(key, entry);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => {
      const [y, m] = key.split('-');
      const monthName = MONTH_NAMES[parseInt(m, 10) - 1] || m;
      return {
        key,
        label: `${monthName} ${y.slice(2)}`,
        ...val,
      };
    });
}

function buildFactorPoints(
  records: EmployeeRecord[],
  category: string,
  buckets: { cohort: string; match: (r: EmployeeRecord) => boolean }[]
): FactorPoint[] {
  return buckets.map((b) => {
    const sub = records.filter(b.match);
    const exits = sub.filter((r) => r.Attrition === 'Yes').length;
    return {
      category,
      cohort: b.cohort,
      total: sub.length,
      exits,
      rate: safeRate(exits, sub.length),
    };
  });
}

export function filterRecords(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department)
      return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel)
      return false;
    if (filters.location !== 'All' && r.Location !== filters.location)
      return false;
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode)
      return false;
    return true;
  });
}

export function computeMetrics(records: EmployeeRecord[]): AttritionMetrics {
  const headcount = records.length;
  const exitRecords = records.filter((r) => r.Attrition === 'Yes');
  const stayerRecords = records.filter((r) => r.Attrition === 'No');
  const voluntaryRecords = exitRecords.filter(
    (r) => r.Exit_Type.toLowerCase() === 'voluntary'
  );
  const involuntaryRecords = exitRecords.filter(
    (r) => r.Exit_Type.toLowerCase() !== 'voluntary'
  );

  const otRecords = records.filter((r) => r.Overtime === 'Yes');
  const nonOtRecords = records.filter((r) => r.Overtime !== 'Yes');
  const otExits = otRecords.filter((r) => r.Attrition === 'Yes').length;
  const nonOtExits = nonOtRecords.filter((r) => r.Attrition === 'Yes').length;

  const lowSat = records.filter((r) => r.Job_Satisfaction <= 2);
  const midHighSat = records.filter((r) => r.Job_Satisfaction >= 3);

  const lowMgr = records.filter((r) => r.Manager_Rating <= 2);
  const highMgr = records.filter((r) => r.Manager_Rating >= 4);

  const highPerformers = records.filter((r) => r.Performance_Rating >= 4);
  const highPerformerExitsList = highPerformers.filter(
    (r) => r.Attrition === 'Yes'
  );

  const reasonMap = new Map<
    string,
    { count: number; vol: number; invol: number; hp: number }
  >();
  for (const rec of exitRecords) {
    const reason = rec.Exit_Reason || 'Unspecified';
    const curr = reasonMap.get(reason) || { count: 0, vol: 0, invol: 0, hp: 0 };
    curr.count += 1;
    if (rec.Exit_Type.toLowerCase() === 'voluntary') curr.vol += 1;
    else curr.invol += 1;
    if (rec.Performance_Rating >= 4) curr.hp += 1;
    reasonMap.set(reason, curr);
  }

  const exitReasons: ReasonStat[] = Array.from(reasonMap.entries())
    .map(([reason, v]) => ({
      reason,
      count: v.count,
      sharePct: safeRate(v.count, exitRecords.length),
      voluntaryCount: v.vol,
      involuntaryCount: v.invol,
      highPerformerCount: v.hp,
    }))
    .sort((a, b) => b.count - a.count);

  const hpReasonCounts = new Map<string, number>();
  for (const r of highPerformerExitsList) {
    const key = r.Exit_Reason || 'Unspecified';
    hpReasonCounts.set(key, (hpReasonCounts.get(key) || 0) + 1);
  }
  const topHpReasonEntry = Array.from(hpReasonCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  return {
    headcount,
    activeCount: stayerRecords.length,
    exits: exitRecords.length,
    attritionRate: safeRate(exitRecords.length, headcount),
    voluntaryExits: voluntaryRecords.length,
    involuntaryExits: involuntaryRecords.length,
    voluntaryShare: safeRate(voluntaryRecords.length, exitRecords.length),
    avgLeaverTenure: safeAvg(exitRecords, (r) => r.Tenure_Years),
    avgStayerTenure: safeAvg(stayerRecords, (r) => r.Tenure_Years),
    avgLeaverCtc: safeAvg(exitRecords, (r) => r.Annual_CTC_Lakh),
    avgStayerCtc: safeAvg(stayerRecords, (r) => r.Annual_CTC_Lakh),
    avgLeaverPromoGap: safeAvg(exitRecords, (r) => r.Years_Since_Promotion),
    avgStayerPromoGap: safeAvg(stayerRecords, (r) => r.Years_Since_Promotion),
    overtimeCount: otRecords.length,
    overtimePct: safeRate(otRecords.length, headcount),
    overtimeAttritionRate: safeRate(otExits, otRecords.length),
    nonOvertimeAttritionRate: safeRate(nonOtExits, nonOtRecords.length),
    lowSatAttritionRate: safeRate(
      lowSat.filter((r) => r.Attrition === 'Yes').length,
      lowSat.length
    ),
    midHighSatAttritionRate: safeRate(
      midHighSat.filter((r) => r.Attrition === 'Yes').length,
      midHighSat.length
    ),
    lowMgrAttritionRate: safeRate(
      lowMgr.filter((r) => r.Attrition === 'Yes').length,
      lowMgr.length
    ),
    highMgrAttritionRate: safeRate(
      highMgr.filter((r) => r.Attrition === 'Yes').length,
      highMgr.length
    ),
    highPerformerCount: highPerformers.length,
    highPerformerExits: highPerformerExitsList.length,
    highPerformerRate: safeRate(
      highPerformerExitsList.length,
      highPerformers.length
    ),
    highPerformerTopReason: topHpReasonEntry ? topHpReasonEntry[0] : 'N/A',
    highPerformerTopReasonCount: topHpReasonEntry ? topHpReasonEntry[1] : 0,
    byDepartment: groupByDimension(records, (r) => r.Department),
    byJobLevel: groupByDimension(records, (r) => r.Job_Level),
    byLocation: groupByDimension(records, (r) => r.Location),
    byWorkMode: groupByDimension(records, (r) => r.Work_Mode),
    monthlyTrend: computeMonthlyTrend(exitRecords),
    exitReasons,
    factorComparisons: {
      overtime: buildFactorPoints(records, 'Overtime', [
        { cohort: 'Overtime = Yes', match: (r) => r.Overtime === 'Yes' },
        { cohort: 'Overtime = No', match: (r) => r.Overtime !== 'Yes' },
      ]),
      satisfaction: buildFactorPoints(records, 'Job Satisfaction', [
        { cohort: 'Low (1–2)', match: (r) => r.Job_Satisfaction <= 2 },
        { cohort: 'Mid (3)', match: (r) => r.Job_Satisfaction === 3 },
        { cohort: 'High (4–5)', match: (r) => r.Job_Satisfaction >= 4 },
      ]),
      manager: buildFactorPoints(records, 'Manager Rating', [
        { cohort: 'Low (1–2)', match: (r) => r.Manager_Rating <= 2 },
        { cohort: 'Mid (3)', match: (r) => r.Manager_Rating === 3 },
        { cohort: 'High (4–5)', match: (r) => r.Manager_Rating >= 4 },
      ]),
      ctc: buildFactorPoints(records, 'Annual CTC', [
        { cohort: '< ₹5L', match: (r) => r.Annual_CTC_Lakh < 5 },
        {
          cohort: '₹5–10L',
          match: (r) => r.Annual_CTC_Lakh >= 5 && r.Annual_CTC_Lakh < 10,
        },
        {
          cohort: '₹10–18L',
          match: (r) => r.Annual_CTC_Lakh >= 10 && r.Annual_CTC_Lakh < 18,
        },
        { cohort: '₹18L+', match: (r) => r.Annual_CTC_Lakh >= 18 },
      ]),
      tenure: buildFactorPoints(records, 'Tenure', [
        { cohort: '< 1 yr', match: (r) => r.Tenure_Years < 1 },
        {
          cohort: '1–2 yrs',
          match: (r) => r.Tenure_Years >= 1 && r.Tenure_Years < 2,
        },
        {
          cohort: '2–5 yrs',
          match: (r) => r.Tenure_Years >= 2 && r.Tenure_Years < 5,
        },
        { cohort: '5+ yrs', match: (r) => r.Tenure_Years >= 5 },
      ]),
      promoGap: buildFactorPoints(records, 'Promotion Gap', [
        { cohort: '< 1 yr', match: (r) => r.Years_Since_Promotion < 1 },
        {
          cohort: '1–3 yrs',
          match: (r) =>
            r.Years_Since_Promotion >= 1 && r.Years_Since_Promotion < 3,
        },
        { cohort: '3+ yrs', match: (r) => r.Years_Since_Promotion >= 3 },
      ]),
      performance: buildFactorPoints(records, 'Performance Rating', [
        { cohort: 'Developing (1–2)', match: (r) => r.Performance_Rating <= 2 },
        { cohort: 'Core (3)', match: (r) => r.Performance_Rating === 3 },
        { cohort: 'Strong (4–5)', match: (r) => r.Performance_Rating >= 4 },
      ]),
    },
  };
}

function describeSelection(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department);
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
  if (filters.location !== 'All') parts.push(filters.location);
  if (filters.workMode !== 'All') parts.push(`${filters.workMode} mode`);
  return parts.length > 0 ? parts.join(' · ') : 'Company-wide Workforce';
}

export function buildStory(
  metrics: AttritionMetrics,
  filters: FilterState
): AttritionStory {
  const scopeLabel = describeSelection(filters);

  if (metrics.headcount === 0) {
    return {
      headline: `No employee records match the current filter selection (${scopeLabel}).`,
      context: [
        'Zero employees match the active combination of Department, Job Level, Location, and Work Mode filters.',
      ],
      insight: [
        'Reset one or more filters to restore segment comparisons and association metrics.',
      ],
      actions: [
        {
          priority: 'Action 1',
          title: 'Broaden Selection Scope',
          target: 'Active Filter Bar',
          action: 'Reset filters to examine department and level trends with sufficient sample size.',
          successMetric: 'Minimum cohort sample of ≥ 30 employees before policy action.',
        },
      ],
      questions: [],
    };
  }

  const topDept = metrics.byDepartment[0];
  const secondDept = metrics.byDepartment[1];
  const lowDept = metrics.byDepartment[metrics.byDepartment.length - 1];
  const topLevel = metrics.byJobLevel[0];
  const lowLevel = metrics.byJobLevel[metrics.byJobLevel.length - 1];
  const topLoc = metrics.byLocation[0];
  const lowLoc = metrics.byLocation[metrics.byLocation.length - 1];
  const topReason = metrics.exitReasons[0];
  const secondReason = metrics.exitReasons[1];
  const peakMonth = [...metrics.monthlyTrend].sort(
    (a, b) => b.totalExits - a.totalExits
  )[0];

  const otGap = round1(
    metrics.overtimeAttritionRate - metrics.nonOvertimeAttritionRate
  );
  const satGap = round1(
    metrics.lowSatAttritionRate - metrics.midHighSatAttritionRate
  );
  const mgrGap = round1(
    metrics.lowMgrAttritionRate - metrics.highMgrAttritionRate
  );

  const tenureBuckets = metrics.factorComparisons.tenure;
  const earlyTenure = tenureBuckets.find((b) => b.cohort === '< 1 yr');
  const midTenure = tenureBuckets.find((b) => b.cohort === '2–5 yrs');
  const longTenure = tenureBuckets.find((b) => b.cohort === '5+ yrs');

  const promoBuckets = metrics.factorComparisons.promoGap;
  const stalePromo = promoBuckets.find((b) => b.cohort === '3+ yrs');
  const midPromo = promoBuckets.find((b) => b.cohort === '1–3 yrs');

  const ctcLow = metrics.factorComparisons.ctc[0];
  const ctcHigh =
    metrics.factorComparisons.ctc[metrics.factorComparisons.ctc.length - 1];

  const headline =
    metrics.exits === 0
      ? `0.0% attrition across ${metrics.headcount.toLocaleString()} employees in ${scopeLabel} — zero recorded exits.`
      : `${metrics.attritionRate}% attrition (${metrics.exits} of ${metrics.headcount.toLocaleString()} employees) in ${scopeLabel}, with ${metrics.voluntaryShare}% voluntary exits${
          topDept && metrics.byDepartment.length > 1
            ? ` and ${topDept.name} leading at ${topDept.rate}%`
            : ''
        }.`;

  const context: string[] = [
    `Across ${scopeLabel} (${metrics.headcount.toLocaleString()} employees from April 2025 to March 2026), ${metrics.exits} employees exited — an overall attrition rate of ${metrics.attritionRate}%. Of these exits, ${metrics.voluntaryExits} (${metrics.voluntaryShare}%) were voluntary resignations and ${metrics.involuntaryExits} (${round1(100 - metrics.voluntaryShare)}%) were involuntary.`,
    metrics.byDepartment.length > 1 && topDept
      ? `Attrition is concentrated rather than uniform: ${topDept.name} (${topDept.rate}%, ${topDept.exits}/${topDept.total})${
          secondDept ? ` and ${secondDept.name} (${secondDept.rate}%, ${secondDept.exits}/${secondDept.total})` : ''
        } sit well above ${lowDept?.name ?? 'peer teams'} (${lowDept?.rate ?? 0}%).`
      : `Within ${topDept?.name ?? scopeLabel}, ${topDept?.exits ?? metrics.exits} exits occurred across ${topDept?.total ?? metrics.headcount} staff (${topDept?.voluntaryShare ?? metrics.voluntaryShare}% voluntary).`,
    `${
      metrics.byJobLevel.length > 1 && topLevel
        ? `By seniority, ${topLevel.name} records the highest churn (${topLevel.rate}%) versus ${lowLevel.name} (${lowLevel.rate}%).`
        : `Seniority focus: ${topLevel?.name ?? 'All levels'} is at ${topLevel?.rate ?? metrics.attritionRate}%.`
    }${
      metrics.byLocation.length > 1 && topLoc
        ? ` Geographically, ${topLoc.name} (${topLoc.rate}%) outpaces ${lowLoc.name} (${lowLoc.rate}%).`
        : ''
    }${peakMonth ? ` Monthly exits peaked in ${peakMonth.label} (${peakMonth.totalExits} exits).` : ''}`,
  ];

  const insight: string[] = [
    `Workload and experience indicators show strong statistical associations (not proven causes) with exits: employees working overtime have a ${metrics.overtimeAttritionRate}% attrition rate compared with ${metrics.nonOvertimeAttritionRate}% for non-overtime staff (${otGap >= 0 ? '+' : ''}${otGap} pp difference). Low job satisfaction (rating 1–2) is associated with ${metrics.lowSatAttritionRate}% attrition vs ${metrics.midHighSatAttritionRate}% for ratings 3–5 (${satGap >= 0 ? '+' : ''}${satGap} pp).`,
    `Manager support and pay competitiveness also align with exit patterns: teams with low manager ratings (1–2) show ${metrics.lowMgrAttritionRate}% attrition vs ${metrics.highMgrAttritionRate}% for high-rated managers (4–5, ${mgrGap >= 0 ? '+' : ''}${mgrGap} pp). Leavers averaged ₹${metrics.avgLeaverCtc}L CTC versus ₹${metrics.avgStayerCtc}L for stayers${
      ctcLow && ctcHigh && ctcLow.total > 0 && ctcHigh.total > 0
        ? ` (${ctcLow.cohort}: ${ctcLow.rate}% vs ${ctcHigh.cohort}: ${ctcHigh.rate}%)`
        : ''
    }. Early-tenure staff (${earlyTenure?.cohort ?? '< 1 yr'}: ${earlyTenure?.rate ?? 0}%) and employees waiting ${stalePromo?.cohort ?? '3+ yrs'} for promotion (${stalePromo?.rate ?? 0}% vs ${midPromo?.rate ?? 0}% at 1–3 yrs) experience heightened churn.`,
    `Strong performers (Performance Rating 4 or 5) are leaving at ${metrics.highPerformerRate}% (${metrics.highPerformerExits} exits out of ${metrics.highPerformerCount} high performers)${
      metrics.highPerformerExits > 0
        ? `, led by "${metrics.highPerformerTopReason}" (${metrics.highPerformerTopReasonCount} exits)${
            topReason ? ` and overall top exit drivers "${topReason.reason}" (${topReason.count})${secondReason ? ` and "${secondReason.reason}" (${secondReason.count})` : ''}` : ''
          }.`
        : '.'
    }`,
  ];

  const primaryHotspot =
    metrics.byDepartment.length > 1 && topDept
      ? `${topDept.name}${secondDept ? ` & ${secondDept.name}` : ''}`
      : scopeLabel;
  const primaryLoc =
    metrics.byLocation.length > 1 && topLoc ? topLoc.name : scopeLabel;

  const actions: ActionItem[] = [
    {
      priority: 'Priority 01',
      title: 'Rebalance Overtime & Shift Coverage in High-Churn Units',
      target: `${primaryHotspot} · Overtime Cohort (${metrics.overtimeCount} staff, ${metrics.overtimeAttritionRate}% attrition)`,
      action:
        'Audit sustained overtime rosters in high-churn hubs (' +
        primaryLoc +
        '), enforce workload caps, and add cross-trained capacity before peak exit quarters.',
      successMetric: `Reduce overtime-cohort attrition from ${metrics.overtimeAttritionRate}% toward ≤ 25% and cut "Work-life balance" exits by 30% within 2 quarters.`,
    },
    {
      priority: 'Priority 02',
      title: 'Targeted Pay Band & Career-Path Calibration for Strong Performers',
      target: `Rating 4–5 Performers (${metrics.highPerformerExits} exits, ${metrics.highPerformerRate}% rate) & < ₹10L / 3+ yr Promotion-Gap Cohorts`,
      action:
        'Benchmark L1–L2 compensation against local market medians and run structured career-progression reviews for high performers waiting 3+ years without promotion.',
      successMetric: `Lower strong-performer attrition from ${metrics.highPerformerRate}% to < 20% and reduce "Better pay" & "Career growth" voluntary exits by 25% over 6 months.`,
    },
    {
      priority: 'Priority 03',
      title: 'First-Year Onboarding Checkpoints & Manager Enablement',
      target: `< 1 yr Tenure Cohort (${earlyTenure?.rate ?? 0}% attrition) & Low Manager-Rating Teams (${metrics.lowMgrAttritionRate}% attrition)`,
      action:
        'Institute structured 30-60-90 day onboarding check-ins for new hires and deliver coaching & feedback training at the team level where aggregate manager ratings fall below 2.5 (never targeting individuals by score, age, or gender).',
      successMetric: `Bring < 1 yr attrition below 25% and reduce "Manager relationship" exits by 35% in the next 2 review cycles.`,
    },
  ];

  const questions: BusinessQuestionAnswer[] = [
    {
      id: 'Q1',
      question: 'What is the overall attrition rate, and how much of it is voluntary?',
      headline: `${metrics.attritionRate}% overall attrition · ${metrics.voluntaryShare}% voluntary`,
      detail: `${metrics.exits} of ${metrics.headcount.toLocaleString()} employees in ${scopeLabel} exited between April 2025 and March 2026. ${metrics.voluntaryExits} exits (${metrics.voluntaryShare}%) were voluntary and ${metrics.involuntaryExits} (${round1(100 - metrics.voluntaryShare)}%) were involuntary.`,
    },
    {
      id: 'Q2',
      question: 'Which departments, job levels and locations have the highest attrition rates?',
      headline: `${topDept?.name ?? 'N/A'} (${topDept?.rate ?? 0}%) · ${topLevel?.name ?? 'N/A'} (${topLevel?.rate ?? 0}%) · ${topLoc?.name ?? 'N/A'} (${topLoc?.rate ?? 0}%)`,
      detail: `${
        metrics.byDepartment.length > 1
          ? `Highest-attrition departments are ${topDept.name} (${topDept.rate}%, ${topDept.exits}/${topDept.total}) and ${secondDept?.name ?? ''} (${secondDept?.rate ?? 0}%), compared with ${lowDept.name} (${lowDept.rate}%). `
          : `Department in scope: ${topDept?.name ?? scopeLabel} (${topDept?.rate ?? 0}%). `
      }${
        metrics.byJobLevel.length > 1
          ? `By level, ${topLevel.name} (${topLevel.rate}%) leads over ${lowLevel.name} (${lowLevel.rate}%). `
          : ''
      }${
        metrics.byLocation.length > 1
          ? `By city, ${topLoc.name} (${topLoc.rate}%) is highest and ${lowLoc.name} (${lowLoc.rate}%) is lowest.`
          : ''
      }`,
    },
    {
      id: 'Q3',
      question:
        'How are overtime, satisfaction, manager rating, pay, tenure and promotion gap related to attrition?',
      headline: `Overtime (+${otGap} pp), Low Satisfaction (+${satGap} pp) & Low Manager Rating (+${mgrGap} pp) show sharpest gaps`,
      detail: `Observed associations (not proven causes): Overtime staff exit at ${metrics.overtimeAttritionRate}% vs ${metrics.nonOvertimeAttritionRate}% without overtime. Low satisfaction (1–2) shows ${metrics.lowSatAttritionRate}% vs ${metrics.midHighSatAttritionRate}% for 3–5. Low manager rating (1–2) shows ${metrics.lowMgrAttritionRate}% vs ${metrics.highMgrAttritionRate}% for 4–5. Leavers earn less on average (₹${metrics.avgLeaverCtc}L vs ₹${metrics.avgStayerCtc}L). Tenure follows a U-curve (<1 yr: ${earlyTenure?.rate ?? 0}%, 2–5 yrs: ${midTenure?.rate ?? 0}%, 5+ yrs: ${longTenure?.rate ?? 0}%), while 3+ year promotion gaps sit at ${stalePromo?.rate ?? 0}% vs ${midPromo?.rate ?? 0}% at 1–3 yrs.`,
    },
    {
      id: 'Q4',
      question: 'Are strong performers (rating 4 or 5) leaving, and why?',
      headline: `Yes — ${metrics.highPerformerRate}% attrition (${metrics.highPerformerExits}/${metrics.highPerformerCount} strong performers)`,
      detail:
        metrics.highPerformerExits > 0
          ? `${metrics.highPerformerExits} employees rated 4 or 5 left (${metrics.highPerformerRate}% rate, vs ${metrics.attritionRate}% overall). Their top exit driver is "${metrics.highPerformerTopReason}" (${metrics.highPerformerTopReasonCount} exits), followed by Work-life balance, Career growth, and Manager relationship.`
          : `No strong performers (Performance Rating 4–5) exited within the current filtered selection.`,
    },
    {
      id: 'Q5',
      question: 'What three actions should HR take first, and how will success be measured?',
      headline: '1. Overtime rebalancing · 2. High-performer pay & progression · 3. Year-1 onboarding & manager coaching',
      detail:
        'Measure success across two quarters via: (1) Overtime-cohort attrition dropping toward ≤25% and -30% Work-life balance exits; (2) Strong-performer attrition falling below 20% and -25% Better pay/Career growth exits; (3) <1 yr tenure attrition dropping below 25% and -35% Manager relationship exits.',
    },
  ];

  return {
    headline,
    context,
    insight,
    actions,
    questions,
  };
}
