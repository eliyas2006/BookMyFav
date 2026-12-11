import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/authContextValue';

const ADMIN_NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Venues', to: '/admin/venues', icon: MapPin },
  { label: 'Bookings', to: '/admin/bookings', icon: Ticket },
  { label: 'Users', to: '/admin/users', icon: Users },
];

function SidebarContent({ user, onNavigate, onLogout }) {
  return (
    <div className="flex h-full flex-col justify-between bg-[#070b14] text-slate-100">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-600/25">
            <ShieldCheck className="h-5 w-5 text-white" />
          </span>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold text-white">
              Book My <span className="text-orange-500">Fav</span>
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Admin Portal
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin sidebar navigation" className="space-y-1.5 px-3 py-5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-md shadow-orange-600/20'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer Admin Info & Actions */}
      <div className="space-y-3 border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-[#0d1322] px-3.5 py-2.5">
          <p className="truncate text-xs font-bold text-white">{user?.name || 'Administrator'}</p>
          <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
        </div>

        <Link
          to="/"
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-orange-500/40 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Customer Site</span>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-64 lg:border-r lg:border-slate-800">
        <SidebarContent user={user} onLogout={handleLogout} />
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-[#070b14] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-red-600">
            <ShieldCheck className="h-4 w-4 text-white" />
          </span>
          <span className="font-display text-base font-extrabold">
            Book My <span className="text-orange-500">Fav</span> Admin
          </span>
        </div>
        <button
          type="button"
          aria-label="Toggle admin sidebar"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-200"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64 shrink-0 shadow-2xl">
            <SidebarContent
              user={user}
              onNavigate={() => setMobileOpen(false)}
              onLogout={handleLogout}
            />
          </div>
          <button
            type="button"
            aria-label="Close admin sidebar"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/60"
          />
        </div>
      )}

      {/* Light Dashboard Workspace */}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
