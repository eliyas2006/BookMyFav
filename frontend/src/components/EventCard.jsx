import { Link } from 'react-router-dom';
import { Calendar, MapPin, Star, ArrowUpRight, Flame } from 'lucide-react';

const BADGE_STYLES = {
  hot: 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-sm shadow-orange-600/30',
  trending: 'bg-orange-500/20 text-orange-300 border border-orange-500/40 backdrop-blur-md',
  upcoming: 'bg-sky-500/20 text-sky-300 border border-sky-500/40 backdrop-blur-md',
};

export default function EventCard({ event }) {
  const badgeStyle = BADGE_STYLES[event.badgeTone] || BADGE_STYLES.trending;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111827]/90 transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-xl hover:shadow-orange-950/30">
      {/* Poster Image */}
      <Link to={`/events/${event.id}`} className="relative aspect-[16/10] w-full overflow-hidden bg-[#0b101d]">
        <img
          src={event.image}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeStyle}`}>
            {event.badgeTone === 'hot' && <Flame className="h-3 w-3" />}
            {event.badge}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {event.rating}
          </span>
        </div>

        {/* Bottom Sport + Urgency Tag */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-100 backdrop-blur-md">
            {event.sportLabel}
          </span>
          <span className="text-[11px] font-semibold text-orange-300">
            {event.seatsLeft}
          </span>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-400">
          {event.league}
        </p>
        <Link to={`/events/${event.id}`} className="mt-1.5 block">
          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-white transition group-hover:text-orange-400">
            {event.title}
          </h3>
        </Link>

        <div className="mb-5 mt-4 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {event.date} · {event.time}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">
              {event.venue}, <strong className="font-semibold text-slate-200">{event.city}</strong>
            </span>
          </div>
        </div>

        {/* Footer Price + Book CTA */}
        <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Starting from</p>
            <p className="font-display text-lg font-extrabold text-white">
              ₹{event.priceFrom.toLocaleString('en-IN')}
            </p>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 transition hover:brightness-110 active:scale-[0.98]"
          >
            <span>Book Tickets</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
