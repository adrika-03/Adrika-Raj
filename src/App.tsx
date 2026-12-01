import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileText, RotateCcw, Upload } from 'lucide-react';
import { EmployeeRecord, FilterState } from './types/hr';
import { parseCsvText, parseUploadedFile } from './utils/dataParser';
import { buildStory, computeMetrics, filterRecords } from './utils/analyticsEngine';
import {
  exportFilteredCsv,
  exportFilteredExcel,
  exportStoryPdf,
} from './utils/exporters';
import { KpiStrip } from './components/KpiStrip';
import { StoryPanel } from './components/StoryPanel';
import { ChartsGrid } from './components/ChartsGrid';
import { BusinessQuestionsPanel } from './components/BusinessQuestionsPanel';
import { RecordsTable } from './components/RecordsTable';
import builtinCsvFallback from './data/HR_Attrition_Dataset.csv?raw';

const BUILTIN_DATASET_PATH = '/assets/aistudio/HR_Attrition_Dataset_b52123c5.csv';

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
};

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [datasetLabel, setDatasetLabel] = useState('Built-in HR Dataset (Apr 2025 – Mar 2026)');
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadBuiltinDataset = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      let csvText = '';
      try {
        const res = await fetch(BUILTIN_DATASET_PATH);
        if (res.ok) {
          const text = await res.text();
          if (text && !text.trimStart().startsWith('<')) {
            csvText = text;
          }
        }
      } catch {
        // Fall back to embedded CSV when running as a standalone single-file HTML
      }
      if (!csvText) {
        csvText = builtinCsvFallback;
      }
      const parsed = parseCsvText(csvText);
      setRecords(parsed);
      setDatasetLabel('Built-in HR Dataset (Apr 2025 – Mar 2026)');
      setIsCustomDataset(false);
      setFilters(INITIAL_FILTERS);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to load built-in HR dataset.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBuiltinDataset();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.length === 0) {
        throw new Error('The uploaded file did not contain any valid employee records.');
      }
      setRecords(parsed);
      setDatasetLabel(file.name);
      setIsCustomDataset(true);
      setFilters(INITIAL_FILTERS);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to parse uploaded file.'
      );
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const filterOptions = useMemo(() => {
    const unique = (getter: (r: EmployeeRecord) => string) =>
      Array.from(new Set(records.map(getter).filter(Boolean))).sort();

    return {
      departments: unique((r) => r.Department),
      jobLevels: unique((r) => r.Job_Level),
      locations: unique((r) => r.Location),
      workModes: unique((r) => r.Work_Mode),
    };
  }, [records]);

  const baselineMetrics = useMemo(() => computeMetrics(records), [records]);

  const filtered = useMemo(
    () => filterRecords(records, filters),
    [records, filters]
  );

  const metrics = useMemo(() => computeMetrics(filtered), [filtered]);
  const story = useMemo(() => buildStory(metrics, filters), [metrics, filters]);

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All' ||
    filters.workMode !== 'All';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AttritionLens
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#story-desk"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Story Desk
            </a>
            <a
              href="#visual-analysis"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Visual Analysis
            </a>
            <a
              href="#business-questions"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Business Q&amp;A
            </a>
            <a
              href="#employee-records"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Records
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              disabled={isLoading || records.length === 0}
              onClick={() =>
                exportStoryPdf(metrics, story, filters, datasetLabel)
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Export PDF Story
            </button>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6"
      >
        {/* Workspace Title & Data / Export Toolbar */}
        <section
          aria-label="Dataset controls and filters"
          className="bg-white border border-slate-200 rounded-xl p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-100">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                HR Attrition Story Desk
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {datasetLabel} · {records.length.toLocaleString()} total records · Built for HR leadership retention planning
              </p>
            </div>

            {/* Data Upload & Download Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="sr-only"
                id="hr-dataset-upload"
              />
              <label
                htmlFor="hr-dataset-upload"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload Excel / CSV
              </label>

              {isCustomDataset && (
                <button
                  type="button"
                  onClick={() => void loadBuiltinDataset()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Use Built-in Data
                </button>
              )}

              <button
                type="button"
                disabled={isLoading || filtered.length === 0}
                onClick={() => exportFilteredExcel(filtered, metrics, filters)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                Download Excel
              </button>

              <button
                type="button"
                disabled={isLoading || filtered.length === 0}
                onClick={() => exportFilteredCsv(filtered, filters)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download CSV
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
            >
              <strong>Dataset Error:</strong> {errorMsg}
            </div>
          )}

          {/* Interactive Filters Row */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label
                htmlFor="filter-department"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Department
              </label>
              <select
                id="filter-department"
                value={filters.department}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, department: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
              >
                <option value="All">All Departments</option>
                {filterOptions.departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-level"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Job Level
              </label>
              <select
                id="filter-level"
                value={filters.jobLevel}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, jobLevel: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
              >
                <option value="All">All Job Levels</option>
                {filterOptions.jobLevels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-location"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Location
              </label>
              <select
                id="filter-location"
                value={filters.location}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, location: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
              >
                <option value="All">All Locations</option>
                {filterOptions.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-workmode"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Work Mode
              </label>
              <select
                id="filter-workmode"
                value={filters.workMode}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, workMode: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
              >
                <option value="All">All Work Modes</option>
                {filterOptions.workModes.map((wm) => (
                  <option key={wm} value={wm}>
                    {wm}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-3">
              <button
                type="button"
                disabled={!hasActiveFilters}
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:pointer-events-none"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Filters
              </button>
            </div>
          </div>
        </section>

        {isLoading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading dataset">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
            <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
          </div>
        ) : (
          <>
            <KpiStrip
              metrics={metrics}
              baselineRate={baselineMetrics.attritionRate}
            />
            <StoryPanel story={story} />
            <ChartsGrid metrics={metrics} />
            <BusinessQuestionsPanel questions={story.questions} />
            <RecordsTable records={filtered} />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            AttritionLens · HR Attrition Story Desk · Synthetic classroom dataset (1,200 records)
          </span>
          <span>
            Policy: Reports group associations only — no individual scoring or age/gender profiling.
          </span>
        </div>
      </footer>
    </div>
  );
}
