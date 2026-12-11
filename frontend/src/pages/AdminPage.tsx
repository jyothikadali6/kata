/**
 * Admin dashboard — stats overview, event CRUD, and live bookings feed.
 */
import { useEffect, useState } from 'react';
import type { Event } from '../types';
import type { BookingAdmin } from '../api/bookings';
import { eventsApi, type EventCreatePayload } from '../api/events';
import { bookingsApi } from '../api/bookings';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { formatCurrency, formatDateTime } from '../utils/format';
import { useToast } from '../context/ToastContext';
import { usePolling } from '../hooks/usePolling';

type Tab = 'events' | 'bookings';

const EMPTY_FORM: EventCreatePayload = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  event_datetime: '',
  ticket_price: 0,
  seats_available: 0,
};

export function AdminPage() {
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<BookingAdmin[]>([]);
  const [tab, setTab] = useState<Tab>('events');
  const [form, setForm] = useState<EventCreatePayload>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addSeatsId, setAddSeatsId] = useState<string | null>(null);
  const [addSeatsCount, setAddSeatsCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const loadEvents = async () => {
    try { setEvents(await eventsApi.list()); } catch {}
  };

  const loadBookings = async () => {
    try { setBookings(await bookingsApi.allBookings()); } catch {}
  };

  // Poll both every 5 seconds for live stats
  usePolling(loadEvents, 5000);
  usePolling(loadBookings, 5000);

  // Stats derived from live data
  const totalSeats = events.reduce((s, e) => s + e.seats_available, 0);
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalRevenue = confirmedBookings.reduce((s, b) => s + b.total_price, 0);

  const stats = [
    { label: 'Total Events', value: events.length, icon: '📅', color: 'from-violet-500 to-indigo-600' },
    { label: 'Active Bookings', value: confirmedBookings.length, icon: '🎟️', color: 'from-emerald-500 to-teal-600' },
    { label: 'Seats Available', value: totalSeats, icon: '💺', color: 'from-blue-500 to-cyan-600' },
    { label: 'Total Revenue', value: formatCurrency(totalRevenue), icon: '💰', color: 'from-amber-500 to-orange-600' },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: name === 'ticket_price' || name === 'seats_available' ? Number(value) : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        await eventsApi.update(editingId, form);
        toast.success('Event updated successfully');
      } else {
        await eventsApi.create(form);
        toast.success('Event created successfully');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      await loadEvents();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (event: Event) => {
    setEditingId(event.id);
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      event_datetime: event.event_datetime.slice(0, 16),
      ticket_price: event.ticket_price,
      seats_available: event.seats_available,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this event? This cannot be undone.')) return;
    try {
      await eventsApi.delete(id);
      toast.success('Event deleted');
      await loadEvents();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Delete failed');
    }
  };

  const handleAddSeats = async () => {
    if (!addSeatsId) return;
    try {
      await eventsApi.addSeats(addSeatsId, addSeatsCount);
      toast.success(`Added ${addSeatsCount} seats`);
      setAddSeatsId(null);
      await loadEvents();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Add seats failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/80">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-gray-900 to-gray-800 text-white py-14 px-4">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-violet-500 rounded-full blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl md:text-5xl font-black">Admin Dashboard</h1>
              <p className="mt-2 text-gray-400">Manage events and monitor bookings in real time</p>
              <div className="mt-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm text-gray-400">Live — updates every 5 seconds</span>
              </div>
            </div>
            <Button onClick={() => { setShowForm(true); setEditingId(null); setForm(EMPTY_FORM); }} className="flex-shrink-0">
              + New Event
            </Button>
          </div>

          {/* Stats */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-xl mb-3 shadow-lg`}>
                  {s.icon}
                </div>
                <p className="text-2xl font-black">{s.value}</p>
                <p className="text-sm text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Event create/edit form modal-style overlay */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20 bg-black/40 backdrop-blur-sm" onClick={() => setShowForm(false)}>
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-900">{editingId ? 'Edit Event' : 'Create New Event'}</h2>
                <button onClick={() => setShowForm(false)} className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Event Code" name="event_code" value={form.event_code} onChange={handleChange} required placeholder="ROCK2027" />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-semibold text-gray-700">Category</label>
                    <select name="category" value={form.category} onChange={handleChange} className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20">
                      {['concert', 'conference', 'sports', 'theatre'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <Input label="Event Name" name="name" value={form.name} onChange={handleChange} required />
                <Input label="Venue" name="venue" value={form.venue} onChange={handleChange} required />
                <Input label="Date & Time" name="event_datetime" type="datetime-local" value={form.event_datetime} onChange={handleChange} required />
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Ticket Price ($)" name="ticket_price" type="number" min={0} step={0.01} value={form.ticket_price} onChange={handleChange} required />
                  <Input label="Seats Available" name="seats_available" type="number" min={1} value={form.seats_available} onChange={handleChange} required />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" loading={loading} className="flex-1">
                    {editingId ? '💾 Save Changes' : '✨ Create Event'}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-100 w-fit mb-6">
          {(['events', 'bookings'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === t
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {t === 'events' ? `📅 Events (${events.length})` : `🎟️ Bookings (${bookings.length})`}
            </button>
          ))}
        </div>

        {/* Events tab */}
        {tab === 'events' && (
          <div className="space-y-3">
            {events.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <p className="text-5xl mb-3">📅</p>
                <p className="font-semibold">No events yet</p>
                <button onClick={() => setShowForm(true)} className="mt-3 text-violet-600 hover:text-violet-700 font-semibold text-sm">Create your first event</button>
              </div>
            )}
            {events.map((event) => (
              <div key={event.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-gray-900 text-base">{event.name}</h3>
                      <span className="text-xs font-mono bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">{event.event_code}</span>
                      <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${
                        event.is_past ? 'bg-gray-100 text-gray-500' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {event.is_past ? 'Past' : 'Active'}
                      </span>
                    </div>
                    <div className="flex gap-4 mt-2 flex-wrap text-sm text-gray-600">
                      <span>📍 {event.venue}</span>
                      <span>📅 {formatDateTime(event.event_datetime)}</span>
                      <span>💰 {formatCurrency(event.ticket_price)}</span>
                      <span className={`font-semibold ${event.seats_available <= 10 && !event.is_sold_out ? 'text-rose-600' : 'text-gray-700'}`}>
                        💺 {event.seats_available} seats
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0 flex-wrap">
                    <Button size="xs" variant="secondary" onClick={() => setAddSeatsId(event.id)}>+ Seats</Button>
                    <Button size="xs" variant="secondary" onClick={() => handleEdit(event)}>Edit</Button>
                    <Button size="xs" variant="danger" onClick={() => handleDelete(event.id)}>Delete</Button>
                  </div>
                </div>
                {addSeatsId === event.id && (
                  <div className="mt-4 pt-4 border-t border-dashed border-gray-200 flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-medium text-gray-700">Add seats:</span>
                    <input
                      type="number"
                      min={1}
                      value={addSeatsCount}
                      onChange={(e) => setAddSeatsCount(Number(e.target.value))}
                      className="w-20 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-violet-500 focus:outline-none"
                    />
                    <Button size="xs" onClick={handleAddSeats}>Confirm</Button>
                    <Button size="xs" variant="ghost" onClick={() => setAddSeatsId(null)}>Cancel</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Bookings tab */}
        {tab === 'bookings' && (
          <div className="space-y-3">
            {bookings.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <p className="text-5xl mb-3">🎟️</p>
                <p className="font-semibold">No bookings yet</p>
              </div>
            )}
            {bookings.map((b) => (
              <div key={b.id} className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow ${
                b.status === 'confirmed' ? 'border-violet-100' : 'border-gray-100 opacity-60'
              }`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-gray-900">{b.event_name}</h3>
                      <span className={`text-xs font-bold rounded-full px-2 py-0.5 ${
                        b.status === 'confirmed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-600'
                      }`}>
                        {b.status === 'confirmed' ? '✓ Confirmed' : '✗ Cancelled'}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-4 text-sm text-gray-600 flex-wrap">
                      <span>👤 <span className="font-semibold text-gray-800">{b.username}</span></span>
                      <span>📍 {b.event_venue}</span>
                      <span>🎟️ {b.tickets} ticket{b.tickets > 1 ? 's' : ''}</span>
                      <span className="font-semibold text-gray-900">💰 {formatCurrency(b.total_price)}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1.5">
                      Booked {formatDateTime(b.booked_at)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
