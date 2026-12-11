/**
 * Admin dashboard — create/update/delete events and add seats.
 * Only reachable by admin users (enforced via route guard + API).
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Event } from '../types';
import { eventsApi, type EventCreatePayload } from '../api/events';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime } from '../utils/format';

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
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState<EventCreatePayload>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addSeatsId, setAddSeatsId] = useState<string | null>(null);
  const [addSeatsCount, setAddSeatsCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user?.role !== 'admin') navigate('/events');
    else loadEvents();
  }, [user]);

  const loadEvents = async () => {
    try {
      const all = await eventsApi.list();
      setEvents(all);
    } catch {}
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: name === 'ticket_price' || name === 'seats_available' ? Number(value) : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (editingId) {
        await eventsApi.update(editingId, form);
        setSuccess('Event updated successfully');
      } else {
        await eventsApi.create(form);
        setSuccess('Event created successfully');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadEvents();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Operation failed');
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
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this event? This cannot be undone.')) return;
    try {
      await eventsApi.delete(id);
      await loadEvents();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Delete failed');
    }
  };

  const handleAddSeats = async () => {
    if (!addSeatsId) return;
    try {
      await eventsApi.addSeats(addSeatsId, addSeatsCount);
      setAddSeatsId(null);
      await loadEvents();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Add seats failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white py-12 px-4">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-4xl font-bold">Admin Dashboard</h1>
          <p className="mt-2 text-gray-400">Manage events and seats</p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-4">
            <h2 className="text-lg font-semibold mb-4">
              {editingId ? 'Edit Event' : 'Create Event'}
            </h2>
            {error && <p className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
            {success && <p className="mb-4 text-sm text-green-700 bg-green-50 p-3 rounded-lg">{success}</p>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Event Code" name="event_code" value={form.event_code} onChange={handleChange} required placeholder="ROCK2027" />
              <Input label="Name" name="name" value={form.name} onChange={handleChange} required />
              <Input label="Venue" name="venue" value={form.venue} onChange={handleChange} required />
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Category</label>
                <select name="category" value={form.category} onChange={handleChange} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none">
                  {['concert', 'conference', 'sports', 'theatre'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <Input label="Date & Time" name="event_datetime" type="datetime-local" value={form.event_datetime} onChange={handleChange} required />
              <Input label="Ticket Price ($)" name="ticket_price" type="number" min={0} step={0.01} value={form.ticket_price} onChange={handleChange} required />
              <Input label="Seats Available" name="seats_available" type="number" min={1} value={form.seats_available} onChange={handleChange} required />
              <div className="flex gap-2 pt-2">
                <Button type="submit" loading={loading} className="flex-1">
                  {editingId ? 'Save Changes' : 'Create Event'}
                </Button>
                {editingId && (
                  <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Event list */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">All Events ({events.length})</h2>
          {events.map((event) => (
            <div key={event.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-gray-900">{event.name}</h3>
                  <p className="text-sm text-gray-500">{event.venue} · {formatDateTime(event.event_datetime)}</p>
                  <div className="flex gap-3 mt-1 text-sm text-gray-600">
                    <span>{formatCurrency(event.ticket_price)}</span>
                    <span>·</span>
                    <span>{event.seats_available} seats</span>
                    <span>·</span>
                    <span className="font-mono text-xs text-gray-400">{event.event_code}</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => setAddSeatsId(event.id)}>+ Seats</Button>
                  <Button size="sm" variant="secondary" onClick={() => handleEdit(event)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(event.id)}>Delete</Button>
                </div>
              </div>
              {addSeatsId === event.id && (
                <div className="mt-3 pt-3 border-t flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    value={addSeatsCount}
                    onChange={(e) => setAddSeatsCount(Number(e.target.value))}
                    className="w-20 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <Button size="sm" onClick={handleAddSeats}>Add Seats</Button>
                  <Button size="sm" variant="ghost" onClick={() => setAddSeatsId(null)}>Cancel</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
