import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { fetchAdminBookings, fetchAdminSummary } from '../../api/adminApi';
import { fetchEvents } from '../../api/eventsApi';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      fetchAdminSummary(),
      fetchAdminBookings({ page: 1, limit: 5 }),
      fetchEvents({ status: 'upcoming', limit: 5, sort: 'date-asc' }),
    ])
      .then(([summaryData, bookingsData, eventsData]) => {
        if (isCancelled) return;
        setSummary(summaryData);
        setRecentBookings(bookingsData.bookings);
        setUpcomingEvents(eventsData.events);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        setErrorMessage(
          err?.response?.data?.message || 'Unable to load dashboard summary statistics.'
        );
        setSummary(null);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [reloadKey]);

  const handleRefresh = () => {
    setIsLoading(true);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  };

  const cards = summary
    ? [
        {
          label: 'Total Events',
          value: summary.totalEvents,
          icon: CalendarDays,
          accent: 'bg-orange-100 text-orange-600',
          to: '/admin/events',
        },
        {
          label: 'Total Venues',
          value: summary.totalVenues,
          icon: MapPin,
          accent: 'bg-sky-100 text-sky-600',
          to: '/admin/venues',
        },
        {
          label: 'Total Bookings',
          value: summary.totalBookings,
          icon: Ticket,
          accent: 'bg-violet-100 text-violet-600',
          to: '/admin/bookings',
        },
        {
          label: 'Confirmed Bookings',
          value: summary.confirmedBookings,
          icon: CheckCircle2,
          accent: 'bg-emerald-100 text-emerald-600',
          to: '/admin/bookings',
        },
        {
          label: 'Cancelled Bookings',
          value: summary.cancelledBookings,
          icon: XCircle,
          accent: 'bg-red-100 text-red-600',
          to: '/admin/bookings',
        },
        {
          label: 'Registered Users',
          value: summary.totalUsers ?? 0,
          icon: Users,
          accent: 'bg-amber-100 text-amber-700',
          to: '/admin/users',
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live database metrics across events, venues, bookings, and registered users.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-orange-500 hover:text-orange-600 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-red-500" />
          <p className="mt-3 font-display text-lg font-bold text-slate-900">
            Failed to Load Dashboard
          </p>
          <p className="mt-1 text-sm text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRefresh}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <>
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:text-orange-500" />
                  </div>
                  <p className="mt-4 font-display text-3xl font-extrabold text-slate-900">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">{card.label}</p>
                </Link>
              );
            })}
          </div>

          {/* Recent Bookings & Upcoming Events Overview */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Bookings Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Recent Bookings
                  </h2>
                  <p className="text-xs text-slate-500">Latest customer reservations</p>
                </div>
                <Link
                  to="/admin/bookings"
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  View all →
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  No bookings recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                    <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Event</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentBookings.map((b) => {
                        const isCancelled = b.status === 'Cancelled';
                        return (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-orange-600">
                              {b.reference}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-800">
                              {b.customerName}
                            </td>
                            <td className="max-w-[180px] truncate px-4 py-3 text-slate-600">
                              {b.eventTitle}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-900">
                              ₹{b.totalPaid.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  isCancelled
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Upcoming Events Overview */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Upcoming Events
                  </h2>
                  <p className="text-xs text-slate-500">Next scheduled fixtures</p>
                </div>
                <Link
                  to="/admin/events"
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  Manage →
                </Link>
              </div>

              {upcomingEvents.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  No upcoming events scheduled.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingEvents.map((ev) => (
                    <div key={ev.mongoId} className="px-5 py-3.5 hover:bg-slate-50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-700">
                          {ev.sportLabel}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">{ev.date}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-bold text-slate-900">{ev.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {ev.venue} · {ev.seatsLeft}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
