import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createVenue,
  deleteVenue,
  fetchVenues,
  updateVenue,
} from '../../api/adminApi';
import { fetchEvents } from '../../api/eventsApi';

const EMPTY_VENUE = { name: '', city: '', state: '', address: '', capacity: '' };

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [cityFilter, setCityFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [reloadKey, setReloadKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_VENUE);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [expandedVenueId, setExpandedVenueId] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      fetchVenues({ city: cityFilter.trim() || undefined }),
      fetchEvents({ status: 'all', limit: 50 }),
    ])
      .then(([list, eventsData]) => {
        if (isCancelled) return;
        setVenues(list);
        setEvents(eventsData.events);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        setErrorMessage(err?.response?.data?.message || 'Unable to load venues.');
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [cityFilter, reloadKey]);

  const eventsByVenueId = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      if (!ev.venueId) continue;
      if (!map.has(ev.venueId)) map.set(ev.venueId, []);
      map.get(ev.venueId).push(ev);
    }
    return map;
  }, [events]);

  const refreshVenues = () => {
    setIsLoading(true);
    setReloadKey((k) => k + 1);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_VENUE);
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (venue) => {
    setEditingId(venue._id);
    setForm({
      name: venue.name,
      city: venue.city,
      state: venue.state,
      address: venue.address,
      capacity: String(venue.capacity),
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFeedback({ type: '', text: '' });

    const capacity = Number(form.capacity);
    if (!form.name.trim() || !form.city.trim() || !form.state.trim() || !form.address.trim()) {
      setFormError('Name, city, state, and address are required.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setFormError('Capacity must be a positive integer.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      address: form.address.trim(),
      capacity,
    };

    setIsSaving(true);
    try {
      if (editingId) {
        await updateVenue(editingId, payload);
        setFeedback({ type: 'success', text: 'Venue updated successfully.' });
      } else {
        await createVenue(payload);
        setFeedback({ type: 'success', text: 'Venue created successfully.' });
      }
      setShowForm(false);
      setEditingId(null);
      refreshVenues();
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Unable to save venue.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async (id) => {
    setDeletingId(id);
    setFeedback({ type: '', text: '' });
    try {
      await deleteVenue(id);
      setPendingDeleteId(null);
      setFeedback({ type: 'success', text: 'Venue deleted successfully.' });
      refreshVenues();
    } catch (err) {
      setPendingDeleteId(null);
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Unable to delete venue.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Venue Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add stadium venues, update seating capacities, and view associated events.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20"
        >
          <Plus className="h-4 w-4" />
          <span>Add Venue</span>
        </button>
      </div>

      {feedback.text && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Modal Dialog for Create / Edit Venue */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Edit Venue' : 'Add New Venue'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Venue Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Wankhede Stadium"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">City *</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  placeholder="Mumbai"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">State *</label>
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                  placeholder="Maharashtra"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Capacity *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.capacity}
                  onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
                  placeholder="33000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="D Road, Churchgate, Mumbai"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : editingId ? 'Update Venue' : 'Create Venue'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* City Search Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setIsLoading(true);
            }}
            placeholder="Filter venues by city (e.g. Mumbai)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-red-500" />
          <p className="mt-2 text-sm text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={refreshVenues}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : venues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-slate-900">No venues found</p>
          <p className="mt-1 text-sm text-slate-500">
            Add a stadium venue or clear your city filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {venues.map((venue) => {
            const associatedEvents = eventsByVenueId.get(venue._id) || [];
            const isExpanded = expandedVenueId === venue._id;

            return (
              <div
                key={venue._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {venue.name}
                    </h3>
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                      {venue.capacity.toLocaleString('en-IN')} seats
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {venue.city}, {venue.state}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{venue.address}</p>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedVenueId((prev) => (prev === venue._id ? null : venue._id))
                    }
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-orange-600"
                  >
                    <CalendarDays className="h-3.5 w-3.5 text-orange-500" />
                    <span>
                      {associatedEvents.length} associated{' '}
                      {associatedEvents.length === 1 ? 'event' : 'events'}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      {associatedEvents.length === 0 ? (
                        <p className="text-slate-500">No events linked to this venue.</p>
                      ) : (
                        <ul className="space-y-1">
                          {associatedEvents.map((ev) => (
                            <li key={ev.mongoId} className="font-medium text-slate-700">
                              • {ev.title} ({ev.status})
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditForm(venue)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-600"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  {pendingDeleteId === venue._id ? (
                    <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
                      <button
                        type="button"
                        disabled={deletingId === venue._id}
                        onClick={() => handleConfirmDelete(venue._id)}
                        className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white"
                      >
                        {deletingId === venue._id ? '...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="rounded bg-white px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(venue._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
