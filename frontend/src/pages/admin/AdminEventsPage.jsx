import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createEvent,
  deleteEvent,
  fetchVenues,
  updateEvent,
  updateEventStatus,
} from '../../api/adminApi';
import { fetchEvents } from '../../api/eventsApi';
import { SPORTS_CATEGORIES } from '../../data/mockSportsData';

const STATUS_OPTIONS = ['upcoming', 'live', 'completed', 'cancelled'];

const EMPTY_CATEGORY = () => ({
  name: '',
  standLabel: '',
  perks: '',
  price: '',
  totalQuantity: '',
  availableQuantity: '',
});

const EMPTY_FORM = () => ({
  title: '',
  slug: '',
  sport: 'cricket',
  league: '',
  venue: '',
  eventDate: '',
  image: '',
  description: '',
  participants: [
    { name: '', shortCode: '' },
    { name: '', shortCode: '' },
  ],
  ticketCategories: [
    {
      name: 'General Admission',
      standLabel: '',
      perks: '',
      price: '999',
      totalQuantity: '100',
      availableQuantity: '100',
    },
  ],
});

function toDateTimeLocal(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [reloadKey, setReloadKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      fetchEvents({
        status: 'all',
        sport: sportFilter !== 'all' ? sportFilter : undefined,
        search: search.trim() || undefined,
        sort: 'date-asc',
        page,
        limit: 10,
      }),
      fetchVenues(),
    ])
      .then(([eventsData, venuesList]) => {
        if (isCancelled) return;
        setEvents(eventsData.events);
        setPagination(eventsData.pagination);
        setVenues(venuesList);
        setErrorMessage('');
      })
      .catch((err) => {
        if (isCancelled) return;
        setErrorMessage(err?.response?.data?.message || 'Unable to load events and venues.');
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [sportFilter, search, page, reloadKey]);

  const refreshList = () => {
    setIsLoading(true);
    setReloadKey((k) => k + 1);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM(),
      venue: venues[0]?._id || '',
    });
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (ev) => {
    setEditingId(ev.mongoId);
    setForm({
      title: ev.title,
      slug: ev.slug,
      sport: ev.sport,
      league: ev.league || '',
      venue: ev.venueId || venues[0]?._id || '',
      eventDate: toDateTimeLocal(ev.eventDate),
      image: ev.image || '',
      description: ev.description || '',
      participants:
        ev.teams?.length > 0
          ? ev.teams.map((t) => ({ name: t.name, shortCode: t.shortCode || '' }))
          : [{ name: '', shortCode: '' }],
      ticketCategories: ev.ticketTiers.map((t) => ({
        _id: t.id,
        name: t.name,
        standLabel: t.standLabel || '',
        perks: t.perks || '',
        price: String(t.price),
        totalQuantity: String(t.totalQuantity),
        availableQuantity: String(t.availableQty),
      })),
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFeedback({ type: '', text: '' });

    if (!form.title.trim() || !form.venue || !form.eventDate || !form.description.trim()) {
      setFormError('Title, venue, event date/time, and description are required.');
      return;
    }

    const validParticipants = form.participants
      .map((p) => ({ name: p.name.trim(), shortCode: p.shortCode.trim().toUpperCase() }))
      .filter((p) => p.name);

    if (validParticipants.length === 0) {
      setFormError('At least one participating team or participant is required.');
      return;
    }

    const parsedCategories = [];
    for (const cat of form.ticketCategories) {
      const price = Number(cat.price);
      const totalQuantity = Number(cat.totalQuantity);
      const availableQuantity =
        cat.availableQuantity === '' ? totalQuantity : Number(cat.availableQuantity);

      if (!cat.name.trim()) {
        setFormError('Each ticket category must have a name.');
        return;
      }
      if (Number.isNaN(price) || price < 0) {
        setFormError(`Price for "${cat.name}" cannot be negative.`);
        return;
      }
      if (!Number.isInteger(totalQuantity) || totalQuantity < 0) {
        setFormError(`Total quantity for "${cat.name}" must be a non-negative integer.`);
        return;
      }
      if (
        !Number.isInteger(availableQuantity) ||
        availableQuantity < 0 ||
        availableQuantity > totalQuantity
      ) {
        setFormError(
          `Available quantity for "${cat.name}" must be between 0 and ${totalQuantity}.`
        );
        return;
      }

      const item = {
        name: cat.name.trim(),
        standLabel: cat.standLabel.trim(),
        perks: cat.perks.trim(),
        price,
        totalQuantity,
        availableQuantity,
      };
      if (cat._id) {
        item._id = cat._id;
      }
      parsedCategories.push(item);
    }

    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      sport: form.sport.trim().toLowerCase(),
      league: form.league.trim(),
      venue: form.venue,
      eventDate: new Date(form.eventDate).toISOString(),
      image: form.image.trim(),
      description: form.description.trim(),
      participants: validParticipants,
      ticketCategories: parsedCategories,
    };

    setIsSaving(true);
    try {
      if (editingId) {
        await updateEvent(editingId, payload);
        setFeedback({ type: 'success', text: 'Event updated successfully.' });
      } else {
        await createEvent(payload);
        setFeedback({ type: 'success', text: 'Event created successfully.' });
      }
      setShowForm(false);
      setEditingId(null);
      refreshList();
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Unable to save event.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (eventMongoId, nextStatus) => {
    setFeedback({ type: '', text: '' });
    try {
      await updateEventStatus(eventMongoId, nextStatus);
      setFeedback({ type: 'success', text: `Event status updated to ${nextStatus}.` });
      refreshList();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to update event status.',
      });
    }
  };

  const handleConfirmDelete = async (eventMongoId) => {
    setDeletingId(eventMongoId);
    setFeedback({ type: '', text: '' });
    try {
      await deleteEvent(eventMongoId);
      setPendingDeleteId(null);
      setFeedback({ type: 'success', text: 'Event deleted successfully.' });
      refreshList();
    } catch (err) {
      setPendingDeleteId(null);
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Unable to delete event.',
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
            Event Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, publish, and manage sports events and ticket categories.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-600/20 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          <span>Create Event</span>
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

      {/* Modal Dialog for Create / Edit Event */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Edit Event' : 'Create New Event'}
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
                <label className="mb-1 block text-xs font-semibold text-slate-700">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Premier T20 Clash: Mumbai vs Bengaluru"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Slug (auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder="premier-t20-clash-mumbai-bengaluru"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Sport *</label>
                <select
                  value={form.sport}
                  onChange={(e) => setForm((f) => ({ ...f, sport: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                >
                  {SPORTS_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Venue *</label>
                <select
                  required
                  value={form.venue}
                  onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                >
                  <option value="">Select a venue...</option>
                  {venues.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name} ({v.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Date & Time *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.eventDate}
                  onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">League</label>
                <input
                  type="text"
                  value={form.league}
                  onChange={(e) => setForm((f) => ({ ...f, league: e.target.value }))}
                  placeholder="National T20 Premier League"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Poster / Image URL
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                  placeholder="/images/hero-stadium.jpg"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Participants */}
            <div className="space-y-2 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Participating Teams / Contenders
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      participants: [...f.participants, { name: '', shortCode: '' }],
                    }))
                  }
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  + Add Participant
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {form.participants.map((p, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Team / Player Name"
                      value={p.name}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          participants: f.participants.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          ),
                        }))
                      }
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Code"
                      maxLength={10}
                      value={p.shortCode}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          participants: f.participants.map((item, i) =>
                            i === idx ? { ...item, shortCode: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 uppercase"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Ticket Categories */}
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Ticket Categories
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      ticketCategories: [...f.ticketCategories, EMPTY_CATEGORY()],
                    }))
                  }
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  + Add Category
                </button>
              </div>
              <div className="space-y-3">
                {form.ticketCategories.map((cat, idx) => (
                  <div
                    key={cat._id || idx}
                    className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-6"
                  >
                    <input
                      type="text"
                      placeholder="Category Name *"
                      value={cat.name}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          ticketCategories: f.ticketCategories.map((c, i) =>
                            i === idx ? { ...c, name: e.target.value } : c
                          ),
                        }))
                      }
                      className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Price (₹)"
                      value={cat.price}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          ticketCategories: f.ticketCategories.map((c, i) =>
                            i === idx ? { ...c, price: e.target.value } : c
                          ),
                        }))
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Total Qty"
                      value={cat.totalQuantity}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          ticketCategories: f.ticketCategories.map((c, i) =>
                            i === idx ? { ...c, totalQuantity: e.target.value } : c
                          ),
                        }))
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Available Qty"
                      value={cat.availableQuantity}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          ticketCategories: f.ticketCategories.map((c, i) =>
                            i === idx ? { ...c, availableQuantity: e.target.value } : c
                          ),
                        }))
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    {form.ticketCategories.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            ticketCategories: f.ticketCategories.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Sport Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              setIsLoading(true);
            }}
            placeholder="Search events by title or team..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by sport"
          value={sportFilter}
          onChange={(e) => {
            setSportFilter(e.target.value);
            setPage(1);
            setIsLoading(true);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
        >
          <option value="all">All Sports</option>
          {SPORTS_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Events Table */}
      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : errorMessage ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-red-500" />
          <p className="mt-2 text-sm text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={refreshList}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-2 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-slate-900">No events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Create your first sports event or adjust your search filters.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Sport</th>
                    <th className="px-5 py-3.5">Venue & Date</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((ev) => (
                    <tr key={ev.mongoId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{ev.title}</p>
                        <p className="text-xs text-slate-500">
                          {ev.ticketTiers.length} categories · {ev.seatsLeft}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                          {ev.sportLabel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <p className="font-medium text-slate-800">
                          {ev.venue} ({ev.city})
                        </p>
                        <p>{ev.date}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Status for ${ev.title}`}
                          value={ev.status}
                          onChange={(e) => handleStatusChange(ev.mongoId, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-600"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          {pendingDeleteId === ev.mongoId ? (
                            <div className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
                              <button
                                type="button"
                                disabled={deletingId === ev.mongoId}
                                onClick={() => handleConfirmDelete(ev.mongoId)}
                                className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white"
                              >
                                {deletingId === ev.mongoId ? '...' : 'Confirm'}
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
                              onClick={() => setPendingDeleteId(ev.mongoId)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => Math.max(1, p - 1));
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <span className="text-xs font-semibold text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => p + 1);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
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
