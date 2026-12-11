import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Info,
  MapPin,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { createBooking } from '../api/bookingsApi';
import { clearBookingDraft, loadBookingDraft } from '../utils/bookingStorage';

export default function BookingSummaryPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const draft = location.state?.draft || loadBookingDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!draft || !draft.eventMongoId || !draft.tierId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#0d1322] p-8">
          <Ticket className="mx-auto h-10 w-10 text-orange-400" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
            No Active Ticket Selection
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Select a sporting event and choose your ticket category first to review a booking
            summary.
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-3 text-sm font-bold text-white"
          >
            <span>Explore Sports Events</span>
          </Link>
        </div>
      </div>
    );
  }

  const handleConfirmBooking = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const booking = await createBooking({
        eventId: draft.eventMongoId,
        ticketCategoryId: draft.tierId,
        quantity: draft.quantity,
      });

      clearBookingDraft();
      navigate(`/booking/confirmation/${encodeURIComponent(booking.reference)}`, {
        state: { booking },
        replace: true,
      });
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          'Unable to confirm your booking right now. Please try again.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={`/events/${draft.eventId}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-orange-400"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Modify Ticket Selection</span>
      </Link>

      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0d1322] shadow-2xl">
        {/* Header */}
        <div className="border-b border-white/10 bg-[#111827] px-6 py-5 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
            Review Your Order
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Booking Summary
          </h1>
        </div>

        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-12">
          {/* Event Details */}
          <div className="space-y-5 md:col-span-7">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#151e33]/50">
              <img
                src={draft.image}
                alt={draft.eventTitle}
                className="h-44 w-full object-cover"
              />
              <div className="p-4">
                <span className="rounded-full bg-orange-500/15 px-2.5 py-1 text-[11px] font-bold text-orange-400">
                  {draft.sportLabel} · {draft.league}
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-white">
                  {draft.eventTitle}
                </h2>
                {draft.teams?.length >= 2 && (
                  <p className="mt-1 text-xs font-medium text-slate-300">
                    {draft.teams[0].name} vs {draft.teams[1].name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#151e33]/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Calendar className="h-4 w-4 text-orange-400" />
                  <span>Match Date & Time</span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-white">{draft.date}</p>
                <p className="text-xs text-slate-300">{draft.time}</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#151e33]/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <MapPin className="h-4 w-4 text-red-400" />
                  <span>Venue</span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-white">{draft.venue}</p>
                <p className="text-xs text-slate-300">{draft.city}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <p>
                <strong>Server-Verified Reservation:</strong> Final ticket availability and total
                pricing are verified atomically by the server upon confirmation.
              </p>
            </div>
          </div>

          {/* Order Breakdown & Confirm CTA */}
          <div className="md:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
              <h3 className="font-display text-lg font-bold text-white">Ticket Breakdown</h3>

              <dl className="mt-4 space-y-3 border-b border-white/10 pb-4 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Ticket Category</dt>
                  <dd className="text-right font-semibold text-white">{draft.tierName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Stadium Stand</dt>
                  <dd className="text-right text-slate-200">{draft.standLabel}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Quantity</dt>
                  <dd className="font-semibold text-white">
                    {draft.quantity} {draft.quantity === 1 ? 'Ticket' : 'Tickets'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Price per Ticket</dt>
                  <dd className="text-slate-200">₹{draft.unitPrice.toLocaleString('en-IN')}</dd>
                </div>
              </dl>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-300">
                  <dt>Subtotal</dt>
                  <dd>₹{draft.subtotal.toLocaleString('en-IN')}</dd>
                </div>
                <div className="flex justify-between text-slate-400">
                  <dt>Booking Fee (6%)</dt>
                  <dd>₹{draft.bookingFee.toLocaleString('en-IN')}</dd>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-3 font-display text-xl font-extrabold text-white">
                  <dt>Estimated Total</dt>
                  <dd className="text-orange-400">
                    ₹{draft.totalAmount.toLocaleString('en-IN')}
                  </dd>
                </div>
              </dl>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmBooking}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isSubmitting ? 'Confirming Reservation...' : 'Confirm Booking'}</span>
              </button>

              <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Instant e-ticket reference saved to your account.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
