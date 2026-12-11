import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import EventCard from './EventCard';

export default function EventSection({
  eyebrow,
  title,
  subtitle,
  events,
  viewAllTo = '/explore',
  viewAllLabel = 'See All',
  headerSlot = null,
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          {eyebrow && (
            <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
              {eyebrow}
            </p>
          )}
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {headerSlot}
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#111827] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-orange-500/40 hover:text-orange-400"
          >
            <span>{viewAllLabel}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#111827]/50 p-10 text-center">
          <p className="text-base font-semibold text-slate-200">
            No matches found for this filter right now.
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Try switching the location or clearing your sport filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}
