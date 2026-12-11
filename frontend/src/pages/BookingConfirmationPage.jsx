import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  QrCode,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react';
import { fetchBookingByReference } from '../api/bookingsApi';

export default function BookingConfirmationPage() {
  const { reference } = useParams();
  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    fetchBookingByReference(reference)
      .then((data) => {
        if (isCancelled) return;
        setBooking(data);
        setNotFound(false);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setErrorMessage(
            err?.response?.data?.message || 'Unable to load booking confirmation.'
          );
        }
        setBooking(null);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [reference, reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[#0d1322]" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#0d1322] p-8">
          <Ticket className="mx-auto h-10 w-10 text-orange-400" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
            Booking Reference Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            We couldn&apos;t locate booking reference{' '}
            <span className="font-mono text-slate-200">{reference}</span> for your account.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/bookings"
              className="rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white"
            >
              Go to My Bookings
            </Link>
            <Link
              to="/explore"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explore Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <h1 className="mt-3 font-display text-2xl font-extrabold text-white">
            Unable to Load Confirmation
          </h1>
          <p className="mt-2 text-sm text-red-200">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const isCancelled = booking.status === 'Cancelled';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0d1322] shadow-2xl">
        {/* Top Status Banner */}
        <div
          className={`border-b border-white/10 px-6 py-8 text-center sm:px-8 ${
            isCancelled
              ? 'bg-gradient-to-r from-red-500/15 via-[#111827] to-slate-900'
              : 'bg-gradient-to-r from-emerald-500/15 via-[#111827] to-orange-500/10'
          }`}
        >
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              isCancelled
                ? 'bg-red-500/20 text-red-400'
                : 'bg-emerald-500/20 text-emerald-400'
            }`}
          >
            {isCancelled ? (
              <XCircle className="h-8 w-8" />
            ) : (
              <CheckCircle2 className="h-8 w-8" />
            )}
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {isCancelled ? 'Booking Cancelled' : 'Booking Confirmed!'}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {isCancelled
              ? 'This reservation has been cancelled and ticket inventory restored.'
              : 'Your stadium pass is confirmed and saved to your account.'}
          </p>

          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-white/15 bg-[#070b14]/80 px-5 py-3">
            <div className="text-left">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Booking Reference
              </p>
              <p className="font-mono text-lg font-extrabold text-orange-400">
                {booking.reference}
              </p>
            </div>
            <span className="h-8 w-px bg-white/10" />
            <div className="text-left">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Status
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isCancelled
                    ? 'bg-red-500/20 text-red-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {booking.status}
              </span>
            </div>
          </div>
        </div>

        {/* Event & Ticket Details */}
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#151e33]/60 p-4 sm:flex-row sm:items-center">
            <img
              src={booking.image}
              alt={booking.eventTitle}
              className="h-24 w-full rounded-lg object-cover sm:w-36"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-orange-400">
                {booking.sportLabel}
                {booking.league ? ` · ${booking.league}` : ''}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                {booking.eventTitle}
              </h2>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-orange-400" />
                  {booking.date} · {booking.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-red-400" />
                  {booking.venue}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Selected Tickets
              </p>
              <p className="mt-2 text-base font-bold text-white">{booking.tier}</p>
              <p className="mt-1 text-xs text-slate-300">
                Quantity:{' '}
                <strong className="text-white">
                  {booking.ticketsCount} {booking.ticketsCount === 1 ? 'Ticket' : 'Tickets'}
                </strong>
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Amount Summary
              </p>
              <div className="mt-2 space-y-1 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>
                    Tickets ({booking.ticketsCount} × ₹{booking.unitPrice.toLocaleString('en-IN')})
                  </span>
                  <span>₹{booking.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Booking Fee</span>
                  <span>₹{booking.bookingFee.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 font-display text-base font-extrabold text-white">
                  <span>Total Amount</span>
                  <span className="text-orange-400">
                    ₹{booking.totalPaid.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Digital Pass Stub */}
          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-dashed border-white/15 bg-[#090e1a] p-4 sm:flex-row">
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-orange-400">
                Digital Stadium Pass
              </p>
              <p className="mt-1 text-xs text-slate-300">
                View, manage, or cancel eligible bookings anytime from My Bookings.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-[#070b14]">
              <QrCode className="h-10 w-10" />
              <span className="font-mono text-xs font-bold">{booking.reference}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              to="/explore"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:border-orange-500/40"
            >
              Explore More Events
            </Link>

            <Link
              to="/bookings"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-600/25 transition hover:brightness-110"
            >
              <span>View in My Bookings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
