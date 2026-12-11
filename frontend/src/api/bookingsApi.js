import apiClient from './client';

function capitalize(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatDateTime(rawDate) {
  if (!rawDate) return { date: 'Date TBA', time: 'Time TBA' };
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return { date: 'Date TBA', time: 'Time TBA' };
  }

  return {
    date: parsed.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    time: parsed.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }),
  };
}

export function mapApiBookingToFrontend(apiBooking) {
  const eventObj = apiBooking.event && typeof apiBooking.event === 'object' ? apiBooking.event : null;
  const venueObj = eventObj?.venue && typeof eventObj.venue === 'object' ? eventObj.venue : null;
  const { date, time } = formatDateTime(eventObj?.eventDate);

  const unitPrice = Number(apiBooking.unitPrice) || 0;
  const quantity = Number(apiBooking.quantity) || 0;
  const totalPaid = Number(apiBooking.totalAmount) || 0;
  const subtotal =
    apiBooking.subtotal !== undefined ? Number(apiBooking.subtotal) : unitPrice * quantity;
  const bookingFee =
    apiBooking.bookingFee !== undefined
      ? Number(apiBooking.bookingFee)
      : Math.max(0, totalPaid - subtotal);

  const rawStatus = String(apiBooking.status || 'confirmed').toLowerCase();

  return {
    id: String(apiBooking._id || apiBooking.bookingReference),
    reference: apiBooking.bookingReference,
    eventId: eventObj?.slug || String(apiBooking.event || ''),
    eventMongoId: eventObj?._id ? String(eventObj._id) : String(apiBooking.event || ''),
    eventTitle: eventObj?.title || 'Sports Event',
    sportLabel: eventObj?.sport ? capitalize(eventObj.sport) : 'Sports',
    league: eventObj?.league || '',
    date,
    time,
    venue: venueObj ? `${venueObj.name}, ${venueObj.city}` : 'Venue TBA',
    image: eventObj?.image || '/images/hero-stadium.jpg',
    tier: apiBooking.ticketCategoryName,
    ticketsCount: quantity,
    unitPrice,
    subtotal,
    bookingFee,
    totalPaid,
    status: rawStatus === 'cancelled' ? 'Cancelled' : 'Confirmed',
    rawStatus,
    createdAt: apiBooking.createdAt,
  };
}

export async function createBooking({ eventId, ticketCategoryId, quantity }) {
  const res = await apiClient.post('/bookings', {
    eventId,
    ticketCategoryId,
    quantity,
  });
  return mapApiBookingToFrontend(res.data.booking);
}

export async function fetchMyBookings({ page = 1, limit = 10 } = {}) {
  const res = await apiClient.get('/bookings/my', {
    params: { page, limit },
  });
  const rawBookings = Array.isArray(res.data?.bookings) ? res.data.bookings : [];
  return {
    bookings: rawBookings.map(mapApiBookingToFrontend),
    pagination: res.data?.pagination || {
      page: 1,
      limit,
      total: rawBookings.length,
      totalPages: 1,
    },
  };
}

export async function fetchBookingByReference(reference) {
  const res = await apiClient.get(`/bookings/${encodeURIComponent(reference)}`);
  return mapApiBookingToFrontend(res.data.booking);
}

export async function cancelBooking(reference) {
  const res = await apiClient.patch(
    `/bookings/${encodeURIComponent(reference)}/cancel`
  );
  return {
    booking: mapApiBookingToFrontend(res.data.booking),
    message: res.data.message || 'Booking cancelled.',
  };
}
