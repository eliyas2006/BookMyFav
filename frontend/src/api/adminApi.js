import { mapApiBookingToFrontend } from './bookingsApi';
import apiClient from './client';
import { mapApiEventToFrontend } from './eventsApi';

export async function fetchAdminSummary() {
  const res = await apiClient.get('/bookings/admin/summary');
  return res.data.summary;
}

export async function fetchVenues(params = {}) {
  const res = await apiClient.get('/venues', { params });
  return Array.isArray(res.data?.venues) ? res.data.venues : [];
}

export async function createVenue(payload) {
  const res = await apiClient.post('/venues', payload);
  return res.data.venue;
}

export async function updateVenue(id, payload) {
  const res = await apiClient.put(`/venues/${encodeURIComponent(id)}`, payload);
  return res.data.venue;
}

export async function deleteVenue(id) {
  const res = await apiClient.delete(`/venues/${encodeURIComponent(id)}`);
  return res.data;
}

export async function createEvent(payload) {
  const res = await apiClient.post('/events', payload);
  return mapApiEventToFrontend(res.data.event);
}

export async function updateEvent(id, payload) {
  const res = await apiClient.put(`/events/${encodeURIComponent(id)}`, payload);
  return mapApiEventToFrontend(res.data.event);
}

export async function updateEventStatus(id, status) {
  const res = await apiClient.patch(`/events/${encodeURIComponent(id)}/status`, { status });
  return mapApiEventToFrontend(res.data.event);
}

export async function deleteEvent(id) {
  const res = await apiClient.delete(`/events/${encodeURIComponent(id)}`);
  return res.data;
}

export async function fetchAdminBookings(params = {}) {
  const res = await apiClient.get('/bookings/admin', { params });
  const rawBookings = Array.isArray(res.data?.bookings) ? res.data.bookings : [];
  const bookings = rawBookings.map((b) => ({
    ...mapApiBookingToFrontend(b),
    customerName: b.user?.name || 'Unknown User',
    customerEmail: b.user?.email || '',
  }));

  return {
    bookings,
    pagination: res.data?.pagination || {
      page: 1,
      limit: 10,
      total: bookings.length,
      totalPages: 1,
    },
  };
}

export async function fetchAdminUsers(params = {}) {
  const res = await apiClient.get('/users/admin', { params });
  const users = Array.isArray(res.data?.users) ? res.data.users : [];
  return {
    users,
    pagination: res.data?.pagination || {
      page: 1,
      limit: 10,
      total: users.length,
      totalPages: 1,
    },
  };
}
