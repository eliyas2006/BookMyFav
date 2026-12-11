import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Menu,
  Search,
  Ticket,
  UserCheck,
  LogOut,
  ShieldCheck,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/authContextValue';
import { SAMPLE_LOCATIONS } from '../data/mockSportsData';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Explore Sports', to: '/explore' },
  { label: 'My Bookings', to: '/bookings' },
];

export default function Navbar({ selectedCity, onSelectCity }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070b14]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand + City Selector */}
        <div className="flex items-center gap-4 lg:gap-6">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-600/25 transition-transform duration-200 group-hover:scale-105">
              <Ticket className="h-5 w-5 text-white" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                Book My <span className="text-orange-500">Fav</span>
              </span>
              <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                Live Sports
              </span>
            </div>
          </Link>

          {/* Static Location Picker (Desktop / Tablet) */}
          <div className="relative hidden sm:block">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-400" />
            <select
              aria-label="Select city"
              value={selectedCity}
              onChange={(e) => onSelectCity(e.target.value)}
              className="appearance-none rounded-full border border-white/10 bg-[#111827] py-1.5 pl-9 pr-8 text-xs font-medium text-slate-200 transition hover:border-orange-500/40 focus:border-orange-500 focus:outline-none"
            >
              {SAMPLE_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.city}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        {/* Desktop Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden max-w-sm flex-1 items-center lg:flex"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search matches, teams, or stadiums..."
              className="w-full rounded-full border border-white/10 bg-[#111827]/90 py-2 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-400 transition focus:border-orange-500/60 focus:bg-[#151e33] focus:outline-none"
            />
          </div>
        </form>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-orange-500/15 text-orange-400'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          {isAuthenticated && user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-orange-500/15 text-orange-400'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <ShieldCheck className="h-4 w-4 text-orange-400" />
              <span>Admin</span>
            </NavLink>
          )}

          {isAuthenticated ? (
            <div className="ml-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111827] px-3 py-2 text-xs font-semibold text-slate-200">
                <UserCheck className="h-4 w-4 text-orange-400" />
                <span className="max-w-[120px] truncate">{user?.name}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="ml-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-orange-600/20 transition hover:brightness-110 active:scale-[0.98]"
            >
              <UserCheck className="h-4 w-4" />
              <span>Login / Register</span>
            </Link>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#111827] text-slate-200 transition hover:border-orange-500/40 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0b101d] px-4 pb-5 pt-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search matches, teams, stadiums..."
                className="w-full rounded-xl border border-white/10 bg-[#151e33] py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </form>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#111827] px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <MapPin className="h-4 w-4 text-orange-400" />
              Sample Location
            </span>
            <select
              aria-label="Select sample location"
              value={selectedCity}
              onChange={(e) => onSelectCity(e.target.value)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none"
            >
              {SAMPLE_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id} className="bg-[#0d1322]">
                  {loc.city}
                </option>
              ))}
            </select>
          </div>

          <nav className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-orange-500/15 text-orange-400'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {isAuthenticated && user?.role === 'admin' && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-orange-500/15 text-orange-400'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4 text-orange-400" />
                <span>Admin Console</span>
              </NavLink>
            )}

            {isAuthenticated ? (
              <div className="mt-2 space-y-2 border-t border-white/10 pt-3">
                <div className="flex items-center gap-2 px-2 text-xs font-semibold text-slate-200">
                  <UserCheck className="h-4 w-4 text-orange-400" />
                  <span>Signed in as {user?.name}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-600/20"
              >
                <UserCheck className="h-4 w-4" />
                <span>Login / Register</span>
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
