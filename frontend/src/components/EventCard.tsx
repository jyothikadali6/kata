import { useState } from 'react';
import type { Event } from '../types';
import { Button } from './ui/Button';
import { categoryColor, categoryIcon, formatCurrency, formatDateTime } from '../utils/format';
import { eventsApi } from '../api/events';
import { useAuth } from '../context/AuthContext';

interface EventCardProps {
  event: Event;
  onBooked?: () => void;
}

export function EventCard({ event, onBooked }: EventCardProps) {
  const { isAuthenticated } = useAuth();
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showBooking, setShowBooking] = useState(false);

  const canBook = !event.is_past && !event.is_sold_out && isAuthenticated;

  const handleBook = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await eventsApi.book(event.id, tickets);
      setSuccess(`🎉 Booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
      setShowBooking(false);
      onBooked?.();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-4 text-white">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-2xl">{categoryIcon(event.category)}</span>
            <h3 className="mt-1 text-lg font-bold">{event.name}</h3>
          </div>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${categoryColor(event.category)} bg-white/20 text-white border border-white/30`}>
            {event.category}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>📍</span>
          <span>{event.venue}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>📅</span>
          <span>{formatDateTime(event.event_datetime)}</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-lg font-bold text-indigo-600">{formatCurrency(event.ticket_price)}</span>
          <span className={`text-xs font-medium ${event.seats_available <= 10 && !event.is_sold_out ? 'text-orange-600' : 'text-gray-500'}`}>
            {event.is_sold_out
              ? '❌ Sold out'
              : event.is_past
              ? '⏰ Past event'
              : `${event.seats_available} seats left`}
          </span>
        </div>

        {/* Success / Error feedback */}
        {success && <p className="text-sm text-green-600 font-medium">{success}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {/* Booking section */}
        {showBooking && canBook && (
          <div className="border-t pt-3 space-y-3">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Tickets:</label>
              <input
                type="number"
                min={1}
                max={event.seats_available}
                value={tickets}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="w-20 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <span className="text-sm text-gray-500">
                = {formatCurrency(event.ticket_price * tickets)}
              </span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleBook} loading={loading}>
                Confirm
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setShowBooking(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {!showBooking && (
          <Button
            size="sm"
            className="w-full"
            disabled={!canBook}
            onClick={() => setShowBooking(true)}
          >
            {event.is_sold_out ? 'Sold Out' : event.is_past ? 'Event Ended' : 'Book Now'}
          </Button>
        )}
      </div>
    </div>
  );
}
