import { useEffect, useState } from 'react';
import type { Event } from '../types';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/EventCard';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState({ name: '', venue: '', category: '', price_min: '', price_max: '' });
  const [isSearching, setIsSearching] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await eventsApi.list();
      setEvents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadEvents(); }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    try {
      const params = {
        ...(search.name && { name: search.name }),
        ...(search.venue && { venue: search.venue }),
        ...(search.category && { category: search.category }),
        ...(search.price_min && { price_min: Number(search.price_min) }),
        ...(search.price_max && { price_max: Number(search.price_max) }),
      };
      const data = await eventsApi.search(params);
      setEvents(data);
    } finally {
      setIsSearching(false);
    }
  };

  const handleReset = () => {
    setSearch({ name: '', venue: '', category: '', price_min: '', price_max: '' });
    loadEvents();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white py-12 px-4">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-4xl font-bold">Upcoming Events</h1>
          <p className="mt-2 text-indigo-200">Find and book your next experience</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Input
              placeholder="Search by name..."
              value={search.name}
              onChange={(e) => setSearch((s) => ({ ...s, name: e.target.value }))}
            />
            <Input
              placeholder="Venue"
              value={search.venue}
              onChange={(e) => setSearch((s) => ({ ...s, venue: e.target.value }))}
            />
            <select
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              value={search.category}
              onChange={(e) => setSearch((s) => ({ ...s, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c || 'All categories'}</option>
              ))}
            </select>
            <Input
              type="number"
              placeholder="Min price"
              value={search.price_min}
              onChange={(e) => setSearch((s) => ({ ...s, price_min: e.target.value }))}
            />
            <Input
              type="number"
              placeholder="Max price"
              value={search.price_max}
              onChange={(e) => setSearch((s) => ({ ...s, price_max: e.target.value }))}
            />
          </div>
          <div className="flex gap-3 mt-4">
            <Button type="submit" loading={isSearching}>Search</Button>
            <Button type="button" variant="secondary" onClick={handleReset}>Reset</Button>
          </div>
        </form>

        {/* Results */}
        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-6xl mb-4">🎟️</p>
            <p className="text-gray-500">No events found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBooked={loadEvents} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
