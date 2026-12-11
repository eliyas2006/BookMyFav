import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import { fetchEventBySlug } from '../api/eventsApi';
import { MAX_TICKETS_PER_ORDER } from '../data/mockSportsData';
import {
  calculatePricing,
  saveBookingDraft,
  validateTicketSelection,
} from '../utils/bookingStorage';

export default function EventDetailsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    fetchEventBySlug(id)
      .then((data) => {
        if (isCancelled) return;
        setEvent(data);
        setNotFound(false);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setErrorMessage(
            err?.response?.data?.message || 'Unable to load event details from the server.'
          );
        }
        setEvent(null);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [id, reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[#0d1322] lg:col-span-8" />
          <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[#0d1322] lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-3xl font-extrabold text-white">Event Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          The requested sporting event could not be found in the current schedule.
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-3 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Browse All Events</span>
        </Link>
      </div>
    );
  }

  if (errorMessage || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h1 className="mt-3 font-display text-2xl font-extrabold text-white">
          Unable to Load Event
        </h1>
        <p className="mt-2 text-sm text-red-200">{errorMessage}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Explore</span>
          </Link>
        </div>
      </div>
    );
  }

  return <EventDetailsContent key={event.id} event={event} />;
}

function EventDetailsContent({ event }) {
  const navigate = useNavigate();

  const tiersWithAvailability = useMemo(
    () =>
      event.ticketTiers.map((tier) => ({
        ...tier,
        remainingQty: Math.max(0, Number(tier.availableQty) || 0),
      })),
    [event]
  );

  const firstAvailableTier =
    tiersWithAvailability.find((t) => t.remainingQty > 0) || tiersWithAvailability[0];

  const [selectedTierId, setSelectedTierId] = useState(firstAvailableTier?.id || '');
  const [ticketCount, setTicketCount] = useState(
    firstAvailableTier && firstAvailableTier.remainingQty >= 2
      ? 2
      : Math.max(1, firstAvailableTier?.remainingQty || 1)
  );
  const [validationError, setValidationError] = useState('');

  const activeTier =
    tiersWithAvailability.find((t) => t.id === selectedTierId) || tiersWithAvailability[0];

  const maxAllowedForTier = activeTier
    ? Math.min(MAX_TICKETS_PER_ORDER, activeTier.remainingQty)
    : 0;
  const pricing = calculatePricing(activeTier?.price || 0, ticketCount);
  const liveValidation = activeTier
    ? validateTicketSelection(ticketCount, activeTier.remainingQty)
    : 'No ticket categories available.';

  const handleSelectTier = (tier) => {
    setSelectedTierId(tier.id);
    setValidationError('');
    if (tier.remainingQty === 0) {
      setTicketCount(0);
    } else if (ticketCount < 1 || ticketCount > tier.remainingQty) {
      setTicketCount(Math.min(2, tier.remainingQty));
    }
  };

  const handleQuantityChange = (nextVal) => {
    if (!activeTier) return;
    const parsed = Number(nextVal);
    if (Number.isNaN(parsed)) {
      setTicketCount(1);
      return;
    }
    const clamped = Math.max(0, Math.min(MAX_TICKETS_PER_ORDER + 2, Math.floor(parsed)));
    setTicketCount(clamped);
    setValidationError(validateTicketSelection(clamped, activeTier.remainingQty));
  };

  const handleProceedToSummary = () => {
    if (!activeTier) return;
    const error = validateTicketSelection(ticketCount, activeTier.remainingQty);
    if (error) {
      setValidationError(error);
      return;
    }

    const draft = {
      eventId: event.id,
      eventMongoId: event.mongoId,
      eventTitle: event.title,
      shortTitle: event.shortTitle,
      teams: event.teams,
      sportLabel: event.sportLabel,
      league: event.league,
      date: event.date,
      time: event.time,
      venue: event.venue,
      city: event.city,
      image: event.image,
      tierId: activeTier.id,
      tierName: activeTier.name,
      standLabel: activeTier.standLabel,
      unitPrice: pricing.unitPrice,
      quantity: pricing.quantity,
      subtotal: pricing.subtotal,
      bookingFee: pricing.bookingFee,
      totalAmount: pricing.totalAmount,
    };

    saveBookingDraft(draft);
    navigate('/booking/summary', { state: { draft } });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link
        to="/explore"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-orange-400"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Explore Sports</span>
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Main Match Information Column */}
        <div className="lg:col-span-7 xl:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1322]">
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              <img
                src={event.image}
                alt={event.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d1322] via-transparent to-black/30" />
              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-gradient-to-r from-orange-500 to-red-600 px-3 py-1 text-xs font-bold text-white">
                  {event.sportLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {event.rating} Fan Rating
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
                {event.league}
              </p>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-4xl">
                {event.title}
              </h1>

              {/* Participating Teams Matchup */}
              {event.teams?.length >= 2 && (
                <div className="mt-6 rounded-2xl border border-white/10 bg-[#151e33]/65 p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    <Users className="h-4 w-4 text-orange-400" />
                    <span>Participating Teams</span>
                  </div>
                  <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-11">
                    <div className="flex items-center gap-3 sm:col-span-5">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${event.teams[0].accent} font-display text-xs font-extrabold text-white shadow`}
                      >
                        {event.teams[0].shortCode}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{event.teams[0].name}</p>
                        {event.teams[0].record && (
                          <p className="text-xs text-slate-400">{event.teams[0].record}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-center sm:col-span-1">
                      <span className="rounded-full border border-orange-500/35 bg-orange-500/15 px-2.5 py-1 text-[11px] font-extrabold text-orange-400">
                        VS
                      </span>
                    </div>

                    <div className="flex items-center gap-3 sm:col-span-5 sm:justify-end sm:text-right">
                      <div className="order-2 sm:order-1">
                        <p className="text-sm font-bold text-white">{event.teams[1].name}</p>
                        {event.teams[1].record && (
                          <p className="text-xs text-slate-400">{event.teams[1].record}</p>
                        )}
                      </div>
                      <span
                        className={`order-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${event.teams[1].accent} font-display text-xs font-extrabold text-white shadow sm:order-2`}
                      >
                        {event.teams[1].shortCode}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Venue, Date and Time */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#151e33]/70 p-3.5">
                  <Calendar className="h-5 w-5 shrink-0 text-orange-400" />
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Date & Match Time
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {event.date} · {event.time}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#151e33]/70 p-3.5">
                  <MapPin className="h-5 w-5 shrink-0 text-red-400" />
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Stadium Venue
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {event.venue}
                      {event.city ? `, ${event.city}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-white/10 pt-6">
                <h2 className="font-display text-lg font-bold text-white">Match Overview</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {event.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Ticket Selection & Pricing Panel */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-white/15 bg-[#0d1322] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-white">
                  Select Tickets
                </h2>
                <p className="text-xs text-slate-400">Choose category and seat count</p>
              </div>
              <span className="rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-400">
                Max {MAX_TICKETS_PER_ORDER}/order
              </span>
            </div>

            {activeTier ? (
              <>
                <div className="mt-5 space-y-3">
                  {tiersWithAvailability.map((tier) => {
                    const active = tier.id === selectedTierId;
                    const soldOut = tier.remainingQty === 0;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => handleSelectTier(tier)}
                        className={`w-full rounded-xl border p-4 text-left transition ${
                          active
                            ? 'border-orange-500 bg-orange-500/10 shadow-md shadow-orange-600/10'
                            : 'border-white/10 bg-[#151e33]/60 hover:border-white/25'
                        } ${soldOut ? 'opacity-65' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">{tier.name}</p>
                            <p className="text-xs font-medium text-slate-300">
                              {tier.standLabel}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{tier.perks}</p>
                          </div>
                          <p className="font-display text-base font-extrabold text-orange-400">
                            ₹{tier.price.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <p
                          className={`mt-2 text-[11px] font-semibold ${
                            soldOut
                              ? 'text-red-400'
                              : tier.remainingQty <= 6
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                          }`}
                        >
                          {soldOut
                            ? 'Sold Out'
                            : `${tier.remainingQty} ticket${tier.remainingQty === 1 ? '' : 's'} available`}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Ticket Quantity Selector */}
                <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-[#151e33]/70 px-4 py-3">
                  <div>
                    <span className="block text-sm font-semibold text-slate-200">
                      Ticket Quantity
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Available: {activeTier.remainingQty}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-label="Decrease ticket quantity"
                      disabled={ticketCount <= 1 || activeTier.remainingQty === 0}
                      onClick={() => handleQuantityChange(ticketCount - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0d1322] text-slate-200 transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      aria-label="Ticket quantity"
                      min={1}
                      max={maxAllowedForTier || 1}
                      disabled={activeTier.remainingQty === 0}
                      value={ticketCount}
                      onChange={(e) => handleQuantityChange(e.target.value)}
                      className="w-12 rounded-lg border border-white/10 bg-[#0d1322] py-1 text-center font-display text-base font-bold text-white focus:border-orange-500 focus:outline-none disabled:opacity-40"
                    />
                    <button
                      type="button"
                      aria-label="Increase ticket quantity"
                      disabled={
                        activeTier.remainingQty === 0 || ticketCount >= maxAllowedForTier
                      }
                      onClick={() => handleQuantityChange(ticketCount + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0d1322] text-slate-200 transition hover:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {(validationError || liveValidation) && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{validationError || liveValidation}</span>
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Ticket Price ({activeTier.name})</span>
                    <span>₹{pricing.unitPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Selected Quantity</span>
                    <span>{pricing.quantity}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Subtotal</span>
                    <span>₹{pricing.subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Sample Booking Fee (6%)</span>
                    <span>₹{pricing.bookingFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2.5 font-display text-lg font-extrabold text-white">
                    <span>Total Amount</span>
                    <span className="text-orange-400">
                      ₹{pricing.totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(liveValidation)}
                  onClick={handleProceedToSummary}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Ticket className="h-4 w-4" />
                  <span>Proceed to Booking Summary</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <p className="mt-5 text-sm text-slate-400">
                No ticket categories are configured for this event yet.
              </p>
            )}

            <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Simulated reservation flow · No real payment charged.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
