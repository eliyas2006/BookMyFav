import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { fetchEvents } from '../api/eventsApi';
import EventCard from '../components/EventCard';
import { SAMPLE_LOCATIONS, SPORTS_CATEGORIES } from '../data/mockSportsData';

export default function ExploreSportsPage({ selectedCity, onSelectCity }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const sportFilter = searchParams.get('sport') || 'all';
  const cityFilter = searchParams.get('city') || selectedCity || 'all';
  const query = searchParams.get('q') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);

  const [sortBy, setSortBy] = useState('date-asc');
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const updateFilters = (nextSport, nextCity, nextQuery, nextPage = 1) => {
    if (nextCity !== selectedCity) {
      onSelectCity(nextCity);
    }

    setIsLoading(true);
    setErrorMessage('');

    const params = {};
    if (nextSport !== 'all') params.sport = nextSport;
    if (nextCity !== 'all') params.city = nextCity;
    if (nextQuery) params.q = nextQuery;
    if (nextPage > 1) params.page = String(nextPage);
    setSearchParams(params, { replace: true });
  };

  const resetAll = () => {
    updateFilters('all', 'all', '', 1);
    setSortBy('date-asc');
  };

  const resolvedCityName = useMemo(() => {
    if (!cityFilter || cityFilter === 'all') return undefined;
    const match = SAMPLE_LOCATIONS.find((loc) => loc.id === cityFilter);
    return match ? match.city : cityFilter;
  }, [cityFilter]);

  useEffect(() => {
    let isCancelled = false;
    const apiSort = sortBy === 'date-desc' ? 'date-desc' : 'date-asc';

    fetchEvents({
      sport: sportFilter !== 'all' ? sportFilter : undefined,
      city: resolvedCityName,
      search: query.trim() || undefined,
      sort: apiSort,
      page,
      limit: 12,
    })
      .then((data) => {
        if (isCancelled) return;
        setEvents(data.events);
        setPagination(data.pagination);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        setErrorMessage(
          err?.response?.data?.message || 'Unable to load sports events from the server.'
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
  }, [sportFilter, resolvedCityName, query, sortBy, page, reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  };

  const sortedEvents = useMemo(() => {
    if (sortBy === 'price-asc') {
      return [...events].sort((a, b) => a.priceFrom - b.priceFrom);
    }
    if (sortBy === 'price-desc') {
      return [...events].sort((a, b) => b.priceFrom - a.priceFrom);
    }
    return events;
  }, [events, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
            Live Sports Directory
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Explore Sports Events
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Filter matches by sport discipline, city, or search by team and event title.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <Filter className="h-4 w-4 text-orange-400" />
          <span>
            Showing <strong className="text-white">{sortedEvents.length}</strong> of{' '}
            {pagination.total} fixtures
          </span>
        </div>
      </div>

      {/* Controls Panel */}
      <div className="mb-8 space-y-4 rounded-2xl border border-white/10 bg-[#0d1322] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => updateFilters(sportFilter, cityFilter, e.target.value, 1)}
              placeholder="Search event title, team, or league..."
              className="w-full rounded-xl border border-white/10 bg-[#151e33] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* City Select */}
          <div className="relative md:col-span-3">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-400" />
            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => updateFilters(sportFilter, e.target.value, query, 1)}
              className="w-full appearance-none rounded-xl border border-white/10 bg-[#151e33] py-2.5 pl-10 pr-4 text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              {SAMPLE_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.city}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Select */}
          <div className="relative md:col-span-3">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Sort events"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full appearance-none rounded-xl border border-white/10 bg-[#151e33] py-2.5 pl-10 pr-4 text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="date-asc">Date: Soonest First</option>
              <option value="date-desc">Date: Latest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Sport Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => updateFilters('all', cityFilter, query, 1)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              sportFilter === 'all'
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white'
                : 'border border-white/10 bg-[#151e33] text-slate-300 hover:border-orange-500/40 hover:text-white'
            }`}
          >
            All Sports
          </button>

          {SPORTS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilters(cat.id, cityFilter, query, 1)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sportFilter === cat.id
                  ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white'
                  : 'border border-white/10 bg-[#151e33] text-slate-300 hover:border-orange-500/40 hover:text-white'
              }`}
            >
              {cat.name}
            </button>
          ))}

          {(sportFilter !== 'all' || cityFilter !== 'all' || query) && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-orange-400 transition hover:bg-orange-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results State */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#111827]"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-10 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <p className="mt-3 font-display text-xl font-bold text-white">Unable to Load Events</p>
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
      ) : sortedEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d1322] p-12 text-center">
          <p className="font-display text-xl font-bold text-white">No matching sports events</p>
          <p className="mt-2 text-sm text-slate-400">
            Try clearing your filters or searching for a different venue or sport.
          </p>
          {(sportFilter !== 'all' || cityFilter !== 'all' || query) && (
            <button
              type="button"
              onClick={resetAll}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-bold text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Show All Events</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {sortedEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateFilters(sportFilter, cityFilter, query, page - 1)}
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
                onClick={() => updateFilters(sportFilter, cityFilter, query, page + 1)}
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
