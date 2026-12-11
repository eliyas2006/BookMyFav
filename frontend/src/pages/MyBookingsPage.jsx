import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  QrCode,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react';
import { cancelBooking, fetchMyBookings } from '../api/bookingsApi';

function BookingCard({
  booking,
  isExpanded,
  onToggleExpand,
  pendingCancelRef,
  cancellingRef,
  onRequestCancel,
  onConfirmCancel,
  onAbortCancel,
}) {
  const isCancelled = booking.status === 'Cancelled';
  const canCancel = booking.status === 'Confirmed';
  const isConfirmingCancel = pendingCancelRef === booking.reference;
  const isCancelling = cancellingRef === booking.reference;

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-[#0d1322] transition ${
        isCancelled
          ? 'border-red-500/25 opacity-85'
          : 'border-white/10 hover:border-orange-500/35'
      }`}
    >
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Match Visual */}
        <div className="relative h-44 md:col-span-4 md:h-auto">
          <img
            src={booking.image}
            alt={booking.eventTitle}
            className={`h-full w-full object-cover ${isCancelled ? 'grayscale' : ''}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1322] via-transparent to-black/30 md:bg-gradient-to-r md:from-transparent md:to-[#0d1322]" />
          <span className="absolute left-3 top-3 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-orange-300 backdrop-blur-md">
            {booking.sportLabel}
          </span>
        </div>

        {/* Ticket Details */}
        <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isCancelled ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-400">
                    <XCircle className="h-3.5 w-3.5" />
                    Cancelled
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {booking.status}
                  </span>
                )}
              </div>

              <span className="font-mono text-xs text-slate-400">
                Ref: <strong className="text-slate-200">{booking.reference}</strong>
              </span>
            </div>

            <h3 className="mt-3 font-display text-xl font-bold text-white sm:text-2xl">
              {booking.eventTitle}
            </h3>

            <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-300 sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-orange-400" />
                <span>
                  {booking.date} · {booking.time}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-red-400" />
                <span>{booking.venue}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 rounded-xl border border-white/10 bg-[#151e33]/70 px-4 py-3 text-xs">
              <div>
                <span className="text-slate-400">Category: </span>
                <strong className="text-white">{booking.tier}</strong>
              </div>
              <div>
                <span className="text-slate-400">Quantity: </span>
                <strong className="text-white">
                  {booking.ticketsCount} {booking.ticketsCount === 1 ? 'Ticket' : 'Tickets'}
                </strong>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Total ({booking.ticketsCount}{' '}
                {booking.ticketsCount === 1 ? 'ticket' : 'tickets'})
              </p>
              <p className="font-display text-lg font-extrabold text-white">
                ₹{booking.totalPaid.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleExpand(booking.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3.5 py-2 text-xs font-bold text-orange-300 transition hover:bg-orange-500/20"
              >
                <QrCode className="h-4 w-4" />
                <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
              </button>

              {canCancel && !isConfirmingCancel && (
                <button
                  type="button"
                  disabled={Boolean(cancellingRef)}
                  onClick={() => onRequestCancel(booking.reference)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>Cancel Booking</span>
                </button>
              )}

              {canCancel && isConfirmingCancel && (
                <div className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/50 px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-red-200">
                    {isCancelling ? 'Cancelling...' : 'Cancel pass?'}
                  </span>
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={() => onConfirmCancel(booking.reference)}
                    className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500 disabled:opacity-50"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={isCancelling}
                    onClick={onAbortCancel}
                    className="rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/20 disabled:opacity-50"
                  >
                    Keep
                  </button>
                </div>
              )}

              <Link
                to={`/booking/confirmation/${encodeURIComponent(booking.reference)}`}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25"
              >
                <span>Pass</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="flex flex-col justify-between gap-4 border-t border-dashed border-white/15 bg-[#090e1a] px-6 py-5 sm:flex-row sm:items-center">
          <div className="space-y-1 text-xs text-slate-300">
            <p className="font-bold uppercase tracking-wider text-orange-400">
              Stadium Digital E-Pass
            </p>
            <p>
              Booking Reference:{' '}
              <strong className="font-mono text-white">{booking.reference}</strong>
            </p>
            <p>
              Breakdown: {booking.ticketsCount} × ₹{booking.unitPrice.toLocaleString('en-IN')} + ₹
              {booking.bookingFee.toLocaleString('en-IN')} booking fee
            </p>
            <p className="text-slate-400">
              Booked on{' '}
              {booking.createdAt
                ? new Date(booking.createdAt).toLocaleDateString('en-IN')
                : 'Recent'}
            </p>
          </div>
          <div className="flex items-center gap-3 self-start rounded-xl border border-white/15 bg-white p-3 text-[#070b14] sm:self-auto">
            <QrCode className="h-14 w-14" />
            <div className="pr-1 font-mono text-xs">
              <p className="font-bold">{booking.reference}</p>
              <p className="text-[10px] text-slate-600">{booking.tier}</p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [expandedPassId, setExpandedPassId] = useState(null);
  const [pendingCancelRef, setPendingCancelRef] = useState(null);
  const [cancellingRef, setCancellingRef] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    fetchMyBookings({ page, limit: 10 })
      .then((data) => {
        if (isCancelled) return;
        setBookings(data.bookings);
        setPagination(data.pagination);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        setErrorMessage(
          err?.response?.data?.message || 'Unable to load your bookings from the server.'
        );
        setBookings([]);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [page, reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  };

  const handleToggleExpand = (id) => {
    setExpandedPassId((prev) => (prev === id ? null : id));
  };

  const handleConfirmCancel = async (reference) => {
    if (cancellingRef) return;
    setCancellingRef(reference);
    setActionError('');

    try {
      await cancelBooking(reference);
      setPendingCancelRef(null);
      setIsLoading(true);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(
        err?.response?.data?.message || 'Unable to cancel booking. Please try again.'
      );
      setPendingCancelRef(null);
    } finally {
      setCancellingRef(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
            Digital Stadium Passes
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            View your confirmed stadium passes, booking references, and manage cancellations.
          </p>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 transition hover:brightness-110"
        >
          <Ticket className="h-4 w-4" />
          <span>Book New Match</span>
        </Link>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{actionError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-48 animate-pulse rounded-2xl border border-white/10 bg-[#0d1322]"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-10 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <p className="mt-3 font-display text-xl font-bold text-white">
            Unable to Load Bookings
          </p>
          <p className="mt-1.5 text-sm text-red-200">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d1322]/70 p-10 text-center">
          <Ticket className="mx-auto h-10 w-10 text-orange-400" />
          <p className="mt-3 font-display text-xl font-bold text-white">No bookings found</p>
          <p className="mt-1.5 text-sm text-slate-400">
            Explore upcoming matches and reserve your seats to view your digital passes here.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            <span>Browse Matches</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-5">
            {bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                isExpanded={expandedPassId === booking.id}
                onToggleExpand={handleToggleExpand}
                pendingCancelRef={pendingCancelRef}
                cancellingRef={cancellingRef}
                onRequestCancel={setPendingCancelRef}
                onConfirmCancel={handleConfirmCancel}
                onAbortCancel={() => setPendingCancelRef(null)}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => Math.max(1, p - 1));
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#111827] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-orange-500/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <span className="text-xs font-semibold text-slate-300">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => p + 1);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#111827] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-orange-500/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
