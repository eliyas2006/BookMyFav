import { Award, Flame, Gauge, Goal, Trophy, Zap } from 'lucide-react';

const ICON_MAP = {
  Trophy,
  Goal,
  Flame,
  Award,
  Gauge,
  Zap,
};

export default function CategoryCard({ category, isActive = false, onClick }) {
  const Icon = ICON_MAP[category.iconName] || Trophy;

  return (
    <button
      type="button"
      onClick={() => onClick?.(category.id)}
      className={`group relative flex min-w-[168px] flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 sm:min-w-0 ${
        isActive
          ? 'border-orange-500 bg-gradient-to-br from-orange-500/20 to-red-600/10 shadow-lg shadow-orange-600/15'
          : 'border-white/10 bg-[#111827]/90 hover:-translate-y-0.5 hover:border-orange-500/40 hover:bg-[#151e33]'
      }`}
    >
      <div className="flex w-full items-center justify-between">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br border ${category.accent} transition-transform duration-200 group-hover:scale-105`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
          {category.eventCount} events
        </span>
      </div>

      <h3 className="mt-4 text-base font-bold text-white transition group-hover:text-orange-400">
        {category.name}
      </h3>
      <p className="mt-0.5 text-xs text-slate-400">{category.tagline}</p>
    </button>
  );
}
