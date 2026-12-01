import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  AttritionMetrics,
  AttritionStory,
  EmployeeRecord,
  FilterState,
} from '../types/hr';

function buildFilterSlug(filters: FilterState): string {
  const parts = [
    filters.department !== 'All' ? filters.department : null,
    filters.jobLevel !== 'All' ? filters.jobLevel : null,
    filters.location !== 'All' ? filters.location : null,
    filters.workMode !== 'All' ? filters.workMode : null,
  ].filter(Boolean);
  if (parts.length === 0) return 'all_employees';
  return parts
    .join('_')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
}

function formatFilterSummary(filters: FilterState): string {
  const active: string[] = [];
  if (filters.department !== 'All') active.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') active.push(`Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') active.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') active.push(`Work Mode: ${filters.workMode}`);
  return active.length > 0 ? active.join(' | ') : 'All Departments, Levels, Locations & Work Modes';
}

export function exportFilteredCsv(
  records: EmployeeRecord[],
  filters: FilterState
): void {
  const worksheet = XLSX.utils.json_to_sheet(records);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `AttritionLens_Filtered_${buildFilterSlug(filters)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFilteredExcel(
  records: EmployeeRecord[],
  metrics: AttritionMetrics,
  filters: FilterState
): void {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: 'Filter Scope', Value: formatFilterSummary(filters) },
    { Metric: 'Headcount', Value: metrics.headcount },
    { Metric: 'Total Exits', Value: metrics.exits },
    { Metric: 'Attrition Rate (%)', Value: metrics.attritionRate },
    { Metric: 'Voluntary Exits', Value: metrics.voluntaryExits },
    { Metric: 'Voluntary Share (%)', Value: metrics.voluntaryShare },
    { Metric: 'Involuntary Exits', Value: metrics.involuntaryExits },
    { Metric: 'Avg Tenure of Leavers (Years)', Value: metrics.avgLeaverTenure },
    { Metric: 'Avg Tenure of Stayers (Years)', Value: metrics.avgStayerTenure },
    { Metric: 'Avg CTC of Leavers (Lakh)', Value: metrics.avgLeaverCtc },
    { Metric: 'Avg CTC of Stayers (Lakh)', Value: metrics.avgStayerCtc },
    { Metric: 'Overtime Attrition Rate (%)', Value: metrics.overtimeAttritionRate },
    { Metric: 'Non-Overtime Attrition Rate (%)', Value: metrics.nonOvertimeAttritionRate },
    { Metric: 'Strong Performers (4-5) Attrition Rate (%)', Value: metrics.highPerformerRate },
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  const dataSheet = XLSX.utils.json_to_sheet(records);
  const deptSheet = XLSX.utils.json_to_sheet(metrics.byDepartment);

  XLSX.utils.book_append_sheet(wb, summarySheet, 'Executive_KPIs');
  XLSX.utils.book_append_sheet(wb, deptSheet, 'Department_Breakdown');
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Filtered_Records');

  XLSX.writeFile(wb, `AttritionLens_Export_${buildFilterSlug(filters)}.xlsx`);
}

export function exportStoryPdf(
  metrics: AttritionMetrics,
  story: AttritionStory,
  filters: FilterState,
  datasetLabel: string
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Header band
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('AttritionLens: HR Attrition Story Brief', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Dataset: ${datasetLabel}   |   Scope: ${formatFilterSummary(filters)}`, margin, y);
  y += 5;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  // Headline finding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(29, 78, 216);
  const headlineLines = doc.splitTextToSize(`Headline Finding: ${story.headline}`, maxWidth);
  doc.text(headlineLines, margin, y);
  y += headlineLines.length * 5 + 4;

  // KPI strip
  const kpis = [
    { label: 'Headcount', val: `${metrics.headcount.toLocaleString()}` },
    { label: 'Total Exits', val: `${metrics.exits} (${metrics.voluntaryShare}% Vol.)` },
    { label: 'Attrition Rate', val: `${metrics.attritionRate}%` },
    { label: 'Avg Leaver Tenure', val: `${metrics.avgLeaverTenure} yrs` },
  ];
  const boxW = (maxWidth - 9) / 4;
  kpis.forEach((k, idx) => {
    const x = margin + idx * (boxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(x, y, boxW, 15, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 3, y + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(k.val, x + 3, y + 11.5);
  });
  y += 22;

  const renderSection = (title: string, paragraphs: string[]) => {
    ensureSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    for (const p of paragraphs) {
      const lines = doc.splitTextToSize(p, maxWidth);
      ensureSpace(lines.length * 4.5 + 3);
      doc.text(lines, margin, y);
      y += lines.length * 4.5 + 2.5;
    }
    y += 3;
  };

  renderSection('01. Context (What Happened)', story.context);
  renderSection('02. Insight (Associations & Drivers)', story.insight);

  // Actions
  ensureSpace(24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text('03. Recommended Actions & Success Metrics', margin, y);
  y += 6;

  story.actions.forEach((act) => {
    const blockText = `${act.priority} - ${act.title} (Target: ${act.target})\nAction: ${act.action}\nMeasure: ${act.successMetric}`;
    const lines = doc.splitTextToSize(blockText, maxWidth - 4);
    ensureSpace(lines.length * 4.4 + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(30, 41, 59);
    doc.text(lines, margin + 2, y);
    y += lines.length * 4.4 + 4;
  });

  // Department table snapshot
  if (metrics.byDepartment.length > 0) {
    ensureSpace(35);
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Department Attrition Snapshot', margin, y);
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Department', margin, y);
    doc.text('Headcount', margin + 65, y);
    doc.text('Exits', margin + 95, y);
    doc.text('Voluntary %', margin + 120, y);
    doc.text('Attrition Rate', margin + 150, y);
    y += 2;
    doc.line(margin, y, pageWidth - margin, y);
    y += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    metrics.byDepartment.forEach((d) => {
      ensureSpace(6);
      doc.text(d.name, margin, y);
      doc.text(String(d.total), margin + 65, y);
      doc.text(String(d.exits), margin + 95, y);
      doc.text(`${d.voluntaryShare}%`, margin + 120, y);
      doc.text(`${d.rate}%`, margin + 150, y);
      y += 5;
    });
  }

  // Ethical footer
  ensureSpace(12);
  y += 4;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note: Insights report cohort-level associations, not proven causation. No individual scoring or demographic profiling is used.',
    margin,
    y
  );

  doc.save(`AttritionLens_Story_${buildFilterSlug(filters)}.pdf`);
}
