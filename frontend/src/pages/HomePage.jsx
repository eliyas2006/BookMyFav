import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MapPin, RefreshCw } from 'lucide-react';
import { fetchEvents } from '../api/eventsApi';
import EventSection from '../components/EventSection';
import HeroSection from '../components/HeroSection';
import SportsCategories from '../components/SportsCategories';
import { SAMPLE_LOCATIONS, SPORTS_CATEGORIES } from '../data/mockSportsData';

export default function HomePage({ selectedCity, onSelectCity }) {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    fetchEvents({ limit: 12, sort: 'date-asc' })
      .then((data) => {
        if (isCancelled) return;
        setEvents(data.events);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        setErrorMessage(
          err?.response?.data?.message || 'Unable to load live sports events from the server.'
        );
        setEvents([]);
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

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  };

  const featuredEvent = useMemo(() => events[0] || null, [events]);

  const trendingEvents = useMemo(
    () => events.filter((ev) => ev.status === 'live' || ev.status === 'upcoming').slice(0, 4),
    [events]
  );

  const upcomingEvents = useMemo(
    () => events.filter((ev) => ev.status === 'upcoming').slice(0, 4),
    [events]
  );

  const activeLocationObj =
    SAMPLE_LOCATIONS.find((l) => l.id === selectedCity) || SAMPLE_LOCATIONS[0];

  const popularNearUserEvents = useMemo(() => {
    if (!selectedCity || selectedCity === 'all') {
      return events.slice(0, 4);
    }
    const targetCity = activeLocationObj.city.toLowerCase();
    return events.filter((ev) => ev.city.toLowerCase() === targetCity).slice(0, 4);
  }, [events, selectedCity, activeLocationObj]);

  const handleCategorySelect = (sportId) => {
    navigate(`/explore?sport=${encodeURIComponent(sportId)}`);
  };

  return (
    <div className="pb-12">
      {/* 1. Hero Section with Featured Event */}
      {isLoading ? (
        <section className="border-b border-white/10 bg-[#070b14] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#0d1322]" />
          </div>
        </section>
      ) : featuredEvent ? (
        <HeroSection featuredEvent={featuredEvent} />
      ) : null}

      {/* 2. Sports Category Navigation */}
      <SportsCategories
        categories={SPORTS_CATEGORIES}
        onSelectCategory={handleCategorySelect}
      />

      {errorMessage ? (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-8 text-center">
            <AlertCircle className="mx-auto h-9 w-9 text-red-400" />
            <h2 className="mt-3 font-display text-xl font-bold text-white">
              Failed to Load Events
            </h2>
            <p className="mt-1.5 text-sm text-red-200">{errorMessage}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 transition hover:brightness-110"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry</span>
            </button>
          </div>
        </section>
      ) : isLoading ? (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#111827]"
              />
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* 3. Trending Matches */}
          <EventSection
            eyebrow="In High Demand"
            title="Trending Matches"
            subtitle="Top fixtures fans are booking right now across major arenas."
            events={trendingEvents}
            viewAllTo="/explore"
            viewAllLabel="All Trending"
          />

          {/* 4. Upcoming Events */}
          <div className="border-y border-white/5 bg-[#0a0f1d]/70">
            <EventSection
              eyebrow="Mark Your Calendar"
              title="Upcoming Events"
              subtitle="Reserve early seats for upcoming championships, derbies, and night sessions."
              events={upcomingEvents}
              viewAllTo="/explore"
              viewAllLabel="Full Schedule"
            />
          </div>

          {/* 5. Popular Events Near User */}
          <EventSection
            eyebrow="Around Your City"
            title={
              selectedCity === 'all'
                ? 'Popular Events Near You'
                : `Popular in ${activeLocationObj.city}`
            }
            subtitle={
              selectedCity === 'all'
                ? 'Switch cities below to browse stadium events by region.'
                : `Showing top live sporting fixtures in ${activeLocationObj.city} (${activeLocationObj.region}).`
            }
            events={popularNearUserEvents}
            viewAllTo={
              selectedCity === 'all'
                ? '/explore'
                : `/explore?city=${encodeURIComponent(selectedCity)}`
            }
            viewAllLabel="Explore City"
            headerSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                {SAMPLE_LOCATIONS.map((loc) => {
                  const active = selectedCity === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => onSelectCity(loc.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-sm shadow-orange-600/25'
                          : 'border border-white/10 bg-[#111827] text-slate-300 hover:border-orange-500/40 hover:text-white'
                      }`}
                    >
                      {loc.id !== 'all' && <MapPin className="h-3 w-3" />}
                      <span>{loc.city}</span>
                    </button>
                  );
                })}
              </div>
            }
          />
        </>
      )}
    </div>
  );
}
