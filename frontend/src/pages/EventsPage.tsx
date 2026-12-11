import { useState } from 'react';
import type { Event } from '../types';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/EventCard';
import { usePolling } from '../hooks/usePolling';

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];
const POLL_MS = 5000;

const categoryIcons: Record<string, string> = {
  '': '✨',
  concert: '🎵',
  conference: '🎤',
  sports: '⚽',
  theatre: '🎭',
};

export function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [search, setSearch] = useState({ name: '', venue: '', category: '', price_min: '', price_max: '' });
  const [appliedSearch, setAppliedSearch] = useState<typeof search | null>(null);
  const [pulse, setPulse] = useState(false);

  const fetchEvents = async () => {
    try {
      let data: Event[];
      if (appliedSearch) {
        const params = {
          ...(appliedSearch.name && { name: appliedSearch.name }),
          ...(appliedSearch.venue && { venue: appliedSearch.venue }),
          ...(appliedSearch.category && { category: appliedSearch.category }),
          ...(appliedSearch.price_min && { price_min: Number(appliedSearch.price_min) }),
          ...(appliedSearch.price_max && { price_max: Number(appliedSearch.price_max) }),
        };
        data = await eventsApi.search(params);
      } else {
        data = await eventsApi.list();
      }
      setEvents(data);
      setLastUpdated(new Date());
      setLoading(false);
      // flash the pulse indicator
      setPulse(true);
      setTimeout(() => setPulse(false), 600);
    } catch {
      setLoading(false);
    }
  };

  // Poll every 5 seconds for live seat counts
  usePolling(fetchEvents, POLL_MS);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch({ ...search });
  };

  const handleReset = () => {
    setSearch({ name: '', venue: '', category: '', price_min: '', price_max: '' });
    setAppliedSearch(null);
  };

  const isFiltered = appliedSearch && Object.values(appliedSearch).some(Boolean);

  return (
    <div className="min-h-screen bg-gray-50/80">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 text-white py-14 px-4">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-1/4 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-300 rounded-full blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl">
          <h1 className="text-4xl md:text-5xl font-black">Upcoming Events</h1>
          <p className="mt-2 text-indigo-200 font-medium">Find and book your next experience</p>

          {/* Live indicator */}
          <div className="mt-4 flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full bg-emerald-400 ${pulse ? 'scale-150' : ''} transition-transform duration-300`} />
            <span className="text-sm text-indigo-200">
              Live — seats update every 5 seconds
              {lastUpdated && (
                <span className="ml-2 opacity-70">
                  · Last updated {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              placeholder="🔍 Search by name..."
              value={search.name}
              onChange={(e) => setSearch((s) => ({ ...s, name: e.target.value }))}
              className="col-span-1 sm:col-span-2 lg:col-span-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
            />
            <input
              placeholder="📍 Venue"
              value={search.venue}
              onChange={(e) => setSearch((s) => ({ ...s, venue: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
            />
            <select
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all cursor-pointer"
              value={search.category}
              onChange={(e) => setSearch((s) => ({ ...s, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryIcons[c]} {c ? c.charAt(0).toUpperCase() + c.slice(1) : 'All categories'}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Min $"
              value={search.price_min}
              onChange={(e) => setSearch((s) => ({ ...s, price_min: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
            />
            <input
              type="number"
              placeholder="Max $"
              value={search.price_max}
              onChange={(e) => setSearch((s) => ({ ...s, price_max: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all"
            />
          </div>
          <div className="flex gap-3 mt-4">
            <button
              type="submit"
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl px-5 py-2.5 text-sm font-semibold transition-all shadow-sm shadow-violet-200 active:scale-95"
            >
              Search
            </button>
            {isFiltered && (
              <button
                type="button"
                onClick={handleReset}
                className="bg-white hover:bg-gray-50 text-gray-700 ring-1 ring-gray-200 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all"
              >
                Clear filters
              </button>
            )}
          </div>
        </form>

        {/* Results header */}
        {!loading && (
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm font-semibold text-gray-600">
              {isFiltered ? `${events.length} result${events.length !== 1 ? 's' : ''} found` : `${events.length} upcoming event${events.length !== 1 ? 's' : ''}`}
            </p>
            {isFiltered && (
              <button onClick={handleReset} className="text-xs text-violet-600 hover:text-violet-700 font-semibold">
                Show all events
              </button>
            )}
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 h-80 animate-pulse">
                <div className="h-36 bg-gray-200 rounded-t-2xl" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-gray-200 rounded-full w-3/4" />
                  <div className="h-3 bg-gray-100 rounded-full w-1/2" />
                  <div className="h-3 bg-gray-100 rounded-full w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-6xl mb-4">🎟️</p>
            <p className="text-xl font-bold text-gray-700">No events found</p>
            <p className="text-gray-400 mt-2 text-sm">Try adjusting your filters</p>
            {isFiltered && (
              <button onClick={handleReset} className="mt-4 text-violet-600 hover:text-violet-700 font-semibold text-sm">
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBooked={() => { /* polling will auto-refresh */ }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
