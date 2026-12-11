import apiClient from './client';

const TEAM_ACCENTS = [
  'from-sky-500 to-blue-700',
  'from-red-500 to-rose-700',
  'from-amber-500 to-orange-700',
  'from-emerald-500 to-teal-700',
];

function formatEventDateTime(rawDate) {
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return { date: 'Date TBA', time: 'Time TBA' };
  }

  const date = parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const time = parsed.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return { date, time };
}

function capitalize(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function mapApiEventToFrontend(apiEvent) {
  const { date, time } = formatEventDateTime(apiEvent.eventDate);

  const ticketTiers = Array.isArray(apiEvent.ticketCategories)
    ? apiEvent.ticketCategories.map((cat) => ({
        id: String(cat._id),
        name: cat.name,
        standLabel: cat.standLabel || cat.name,
        perks: cat.perks || 'Standard stadium entry',
        price: Number(cat.price) || 0,
        totalQuantity: Number(cat.totalQuantity) || 0,
        availableQty: Number(cat.availableQuantity) || 0,
      }))
    : [];

  const prices = ticketTiers.map((t) => t.price);
  const priceFrom = prices.length > 0 ? Math.min(...prices) : 0;
  const totalAvailable = ticketTiers.reduce((sum, t) => sum + t.availableQty, 0);

  const teams = Array.isArray(apiEvent.participants)
    ? apiEvent.participants.map((p, index) => ({
        name: p.name,
        shortCode: p.shortCode || p.name.slice(0, 3).toUpperCase(),
        record: '',
        accent: TEAM_ACCENTS[index % TEAM_ACCENTS.length],
      }))
    : [];

  const cityName = apiEvent.venue?.city || '';
  const status = apiEvent.status || 'upcoming';

  const badgeMap = {
    live: { badge: 'Live Now', badgeTone: 'hot' },
    upcoming: { badge: 'Upcoming', badgeTone: 'upcoming' },
    completed: { badge: 'Completed', badgeTone: 'trending' },
    cancelled: { badge: 'Cancelled', badgeTone: 'hot' },
  };
  const badgeInfo = badgeMap[status] || badgeMap.upcoming;

  return {
    id: apiEvent.slug,
    mongoId: String(apiEvent._id),
    slug: apiEvent.slug,
    title: apiEvent.title,
    shortTitle: apiEvent.title,
    sport: apiEvent.sport,
    sportLabel: capitalize(apiEvent.sport),
    league: apiEvent.league || `${capitalize(apiEvent.sport)} Series`,
    teams,
    date,
    time,
    eventDate: apiEvent.eventDate,
    venue: apiEvent.venue?.name || 'Venue TBA',
    venueId: apiEvent.venue?._id ? String(apiEvent.venue._id) : '',
    city: cityName,
    cityId: cityName.toLowerCase().replace(/\s+/g, '-'),
    priceFrom,
    image: apiEvent.image || '/images/hero-stadium.jpg',
    status,
    badge: badgeInfo.badge,
    badgeTone: badgeInfo.badgeTone,
    seatsLeft: totalAvailable > 0 ? `${totalAvailable} seats left` : 'Sold Out',
    rating: '4.8',
    description: apiEvent.description || '',
    ticketTiers,
  };
}

export async function fetchEvents(params = {}) {
  const res = await apiClient.get('/events', { params });
  const rawEvents = Array.isArray(res.data?.events) ? res.data.events : [];
  return {
    events: rawEvents.map(mapApiEventToFrontend),
    pagination: res.data?.pagination || {
      page: 1,
      limit: rawEvents.length || 12,
      total: rawEvents.length,
      totalPages: 1,
    },
  };
}

export async function fetchEventBySlug(slug) {
  const res = await apiClient.get(`/events/${encodeURIComponent(slug)}`);
  if (!res.data?.event) {
    throw new Error('Event payload missing.');
  }
  return mapApiEventToFrontend(res.data.event);
}
