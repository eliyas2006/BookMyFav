import { Link } from 'react-router-dom';
import { ShieldCheck, Ticket, Zap, MapPin } from 'lucide-react';
import { SPORTS_CATEGORIES, SAMPLE_LOCATIONS } from '../data/mockSportsData';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#050811]">
      {/* Trust Strip */}
      <div className="border-b border-white/10 bg-[#0a0f1d]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">100% Official Stadium Passes</p>
              <p className="text-xs text-slate-400">Direct venue-verified digital tickets</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
              <Zap className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Instant QR Gate Entry</p>
              <p className="text-xs text-slate-400">Skip physical box office queues</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Major Venues Nationwide</p>
              <p className="text-xs text-slate-400">Cricket, Football, Motorsport & more</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600">
              <Ticket className="h-4 w-4 text-white" />
            </span>
            <span className="font-display text-lg font-extrabold text-white">
              Book My <span className="text-orange-500">Fav</span>
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Your premier destination for live stadium tickets, derby nights, and championship
            hospitality across major sports arenas.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Explore Sports
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            {SPORTS_CATEGORIES.map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/explore?sport=${cat.id}`}
                  className="transition hover:text-orange-400"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Sample Stadium Cities
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            {SAMPLE_LOCATIONS.filter((l) => l.id !== 'all').map((loc) => (
              <li key={loc.id}>
                <Link
                  to={`/explore?city=${loc.id}`}
                  className="transition hover:text-orange-400"
                >
                  {loc.city} ({loc.stadiumCount} venues)
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Quick Navigation
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li>
              <Link to="/" className="transition hover:text-orange-400">
                Home
              </Link>
            </li>
            <li>
              <Link to="/explore" className="transition hover:text-orange-400">
                Explore All Events
              </Link>
            </li>
            <li>
              <Link to="/bookings" className="transition hover:text-orange-400">
                My Bookings
              </Link>
            </li>
            <li>
              <Link to="/auth" className="transition hover:text-orange-400">
                Login / Register
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {CURRENT_YEAR} Book My Fav Sports Entertainment. Phase 1 UI Preview.</p>
          <p>Static showcase data · Frontend foundation</p>
        </div>
      </div>
    </footer>
  );
}
