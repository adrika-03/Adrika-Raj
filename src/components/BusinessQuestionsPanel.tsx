import { BusinessQuestionAnswer } from '../types/hr';

interface BusinessQuestionsPanelProps {
  questions: BusinessQuestionAnswer[];
}

export function BusinessQuestionsPanel({
  questions,
}: BusinessQuestionsPanelProps) {
  if (questions.length === 0) return null;

  return (
    <section
      id="business-questions"
      aria-labelledby="bq-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8"
    >
      <div className="pb-5 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="bq-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Core Business Questions Answered
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Live answers computed directly from the active dataset and filter selection.
          </p>
        </div>
        <span className="text-xs text-slate-500">
          5 Decision Questions · Updated dynamically
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {questions.map((item) => (
          <div
            key={item.id}
            className="py-4 first:pt-5 last:pb-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start"
          >
            <div className="lg:col-span-4">
              <span className="text-xs font-mono font-semibold text-[#1D4ED8]">
                {item.id}
              </span>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                {item.question}
              </h3>
            </div>
            <div className="lg:col-span-8">
              <p className="text-sm font-semibold text-slate-900 tabular-nums">
                {item.headline}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 tabular-nums">
                {item.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
