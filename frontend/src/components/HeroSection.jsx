import { Link } from 'react-router-dom';
import { Calendar, Flame, MapPin, ShieldCheck, Ticket, ArrowRight } from 'lucide-react';

export default function HeroSection({ featuredEvent }) {
  if (!featuredEvent) return null;

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#070b14]">
      {/* Background Image + Gradient Overlays */}
      <div className="absolute inset-0">
        <img
          src={featuredEvent.image}
          alt={featuredEvent.title}
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070b14] via-[#070b14]/85 to-[#070b14]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/60" />
      </div>

      {/* Subtle Ambient Accent Glow */}
      <div className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-orange-600/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="lg:col-span-8">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-orange-300 backdrop-blur-md">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span>Featured Blockbuster Event</span>
              <span className="h-1 w-1 rounded-full bg-orange-400" />
              <span>{featuredEvent.sportLabel}</span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              {featuredEvent.title}
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {featuredEvent.description}
            </p>

            {/* Key Event Metadata Pills */}
            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-200 sm:gap-4 sm:text-sm">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d1322]/85 px-3.5 py-2 backdrop-blur-md">
                <Calendar className="h-4 w-4 text-orange-400" />
                <span>
                  {featuredEvent.date} · {featuredEvent.time}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d1322]/85 px-3.5 py-2 backdrop-blur-md">
                <MapPin className="h-4 w-4 text-red-400" />
                <span>
                  {featuredEvent.venue}, {featuredEvent.city}
                </span>
              </div>
            </div>

            {/* Hero Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={`/events/${featuredEvent.id}`}
                className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-orange-600/30 transition hover:brightness-110 active:scale-[0.98] sm:text-base"
              >
                <Ticket className="h-5 w-5" />
                <span>Book Tickets · From ₹{featuredEvent.priceFrom.toLocaleString('en-IN')}</span>
              </Link>

              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-orange-500/40 hover:bg-white/10 sm:text-base"
              >
                <span>Explore All Matches</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Quick-Pass Summary Card */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/15 bg-[#0d1322]/90 p-5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
                    {featuredEvent.league}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-white">Live Seat Tiers Open</p>
                </div>
                <span className="rounded-full bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300">
                  {featuredEvent.seatsLeft}
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {featuredEvent.ticketTiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#151e33]/75 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{tier.name}</p>
                      <p className="text-[11px] text-slate-400">{tier.perks}</p>
                    </div>
                    <p className="font-display text-sm font-bold text-orange-400">
                      ₹{tier.price.toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Verified mobile e-tickets delivered instantly after booking.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
