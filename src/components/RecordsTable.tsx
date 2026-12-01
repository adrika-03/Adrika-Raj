import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { EmployeeRecord } from '../types/hr';

interface RecordsTableProps {
  records: EmployeeRecord[];
}

const PAGE_SIZE = 10;

export function RecordsTable({ records }: RecordsTableProps) {
  const [search, setSearch] = useState('');
  const [exitsOnly, setExitsOnly] = useState(false);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (exitsOnly && r.Attrition !== 'Yes') return false;
      if (!q) return true;
      return (
        r.Employee_ID.toLowerCase().includes(q) ||
        r.Department.toLowerCase().includes(q) ||
        r.Job_Level.toLowerCase().includes(q) ||
        r.Location.toLowerCase().includes(q) ||
        r.Exit_Reason.toLowerCase().includes(q)
      );
    });
  }, [records, search, exitsOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <section
      id="employee-records"
      aria-labelledby="records-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 id="records-heading" className="text-lg font-semibold text-slate-900">
            Filtered Workforce Records
          </h2>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Showing {filtered.length.toLocaleString()} of {records.length.toLocaleString()} filtered records · Synthetic classroom dataset (Apr 2025 – Mar 2026)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, dept, city, reason..."
              aria-label="Search filtered employee records"
              className="pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8] w-60"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setExitsOnly((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={exitsOnly}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              exitsOnly
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {exitsOnly ? 'Showing Exits Only' : 'Exits Only'}
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 font-medium">
              <th className="py-2.5 pr-4 whitespace-nowrap">Employee ID</th>
              <th className="py-2.5 pr-4 whitespace-nowrap">Department</th>
              <th className="py-2.5 pr-4 whitespace-nowrap">Job Level</th>
              <th className="py-2.5 pr-4 whitespace-nowrap">Location</th>
              <th className="py-2.5 pr-4 whitespace-nowrap">Mode</th>
              <th className="py-2.5 pr-4 text-right whitespace-nowrap">Tenure</th>
              <th className="py-2.5 pr-4 text-right whitespace-nowrap">CTC (L)</th>
              <th className="py-2.5 pr-4 whitespace-nowrap">Overtime</th>
              <th className="py-2.5 pr-4 text-right whitespace-nowrap">Perf.</th>
              <th className="py-2.5 pr-4 whitespace-nowrap">Status</th>
              <th className="py-2.5 whitespace-nowrap">Exit Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-10 text-center text-sm text-slate-500">
                  No records match the current search or filter criteria.
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.Employee_ID}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-2.5 pr-4 font-mono text-slate-900 whitespace-nowrap">
                    {row.Employee_ID}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-800 whitespace-nowrap">
                    {row.Department}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">
                    {row.Job_Level}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700 whitespace-nowrap">
                    {row.Location}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">
                    {row.Work_Mode}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {row.Tenure_Years.toFixed(1)}y
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    ₹{row.Annual_CTC_Lakh.toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700 whitespace-nowrap">
                    {row.Overtime}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                    {row.Performance_Rating}/5
                  </td>
                  <td
                    className={`py-2.5 pr-4 font-medium whitespace-nowrap ${
                      row.Attrition === 'Yes'
                        ? 'text-[#DC2626]'
                        : 'text-[#15803D]'
                    }`}
                  >
                    {row.Attrition === 'Yes'
                      ? `Exited (${row.Exit_Type || 'Exit'})`
                      : 'Active'}
                  </td>
                  <td className="py-2.5 text-slate-600 whitespace-nowrap">
                    {row.Attrition === 'Yes' ? row.Exit_Reason || '—' : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filtered.length > PAGE_SIZE && (
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
