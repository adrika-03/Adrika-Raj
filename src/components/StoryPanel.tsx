import { AttritionStory } from '../types/hr';

interface StoryPanelProps {
  story: AttritionStory;
}

export function StoryPanel({ story }: StoryPanelProps) {
  return (
    <section
      id="story-desk"
      aria-labelledby="story-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8"
    >
      {/* Headline Finding */}
      <div className="pb-6 border-b border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Executive Story Brief · Context, Insight &amp; Action</span>
          <span>Reports cohort associations, not proven causation</span>
        </div>
        <h2
          id="story-heading"
          className="mt-2.5 text-xl lg:text-2xl font-semibold tracking-tight text-slate-900 text-balance max-w-4xl"
        >
          {story.headline}
        </h2>
      </div>

      {/* Context - Insight - Action 3-Column Layout */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 01. Context */}
        <div className="space-y-3">
          <div className="pb-2 border-b border-slate-100 flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              01. Context — What Happened
            </h3>
            <span className="text-xs text-slate-500">Scale &amp; Hotspots</span>
          </div>
          <div className="space-y-3 text-sm leading-relaxed text-slate-700">
            {story.context.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>

        {/* 02. Insight */}
        <div className="space-y-3">
          <div className="pb-2 border-b border-slate-100 flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              02. Insight — Why It Matters
            </h3>
            <span className="text-xs text-slate-500">Observed Associations</span>
          </div>
          <div className="space-y-3 text-sm leading-relaxed text-slate-700">
            {story.insight.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>

        {/* 03. Recommended Action */}
        <div className="space-y-3">
          <div className="pb-2 border-b border-slate-100 flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              03. Recommended Action
            </h3>
            <span className="text-xs text-slate-500">Next Two Quarters</span>
          </div>
          <div className="divide-y divide-slate-100">
            {story.actions.map((item, idx) => (
              <div key={idx} className={idx === 0 ? 'pb-3.5' : 'py-3.5 last:pb-0'}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1D4ED8]">
                    {item.priority}
                  </span>
                  <span className="text-xs text-slate-500 truncate max-w-[220px]">
                    {item.target}
                  </span>
                </div>
                <h4 className="mt-1 text-sm font-semibold text-slate-900">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.action}
                </p>
                <p className="mt-1.5 text-xs font-medium text-slate-800">
                  Success measure: {item.successMetric}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
