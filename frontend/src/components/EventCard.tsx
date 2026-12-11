import { useState } from 'react';
import type { Event } from '../types';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { categoryColor, categoryIcon, formatCurrency, formatDateTime } from '../utils/format';
import { eventsApi } from '../api/events';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface EventCardProps {
  event: Event;
  onBooked?: () => void;
}

export function EventCard({ event, onBooked }: EventCardProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const canBook = !event.is_past && !event.is_sold_out && isAuthenticated;
  const seatPercent = ((event.seats_available / 100) * 100).toFixed(0);
  const isLowStock = event.seats_available <= 10 && event.seats_available > 0;

  const handleBook = async () => {
    setLoading(true);
    try {
      await eventsApi.book(event.id, tickets);
      toast.success(`🎉 Booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
      setShowModal(false);
      setTickets(1);
      onBooked?.();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Booking failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="group bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-xl hover:scale-[1.02] transition-all duration-300">
        {/* Header */}
        <div className={`relative p-5 pb-16 bg-gradient-to-br ${categoryColor(event.category)} text-white`}>
          {/* Category badge */}
          <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-white/20 backdrop-blur-sm rounded-full px-2.5 py-1 border border-white/30">
            <span className="text-sm">{categoryIcon(event.category)}</span>
            <span className="text-xs font-bold uppercase tracking-wide">{event.category}</span>
          </div>

          {/* Event icon */}
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center mb-3 border border-white/20">
            <span className="text-3xl">{categoryIcon(event.category)}</span>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold leading-tight">{event.name}</h3>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 -mt-12 relative z-10">
          {/* Price card */}
          <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-2xl p-4 border border-violet-100">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider">Ticket Price</p>
                <p className="text-2xl font-extrabold text-violet-700">{formatCurrency(event.ticket_price)}</p>
              </div>
              {isLowStock && (
                <div className="flex items-center gap-1.5 bg-rose-100 text-rose-700 rounded-full px-2.5 py-1 text-xs font-bold animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  Selling fast!
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="space-y-2.5 text-sm">
            <div className="flex items-start gap-2 text-gray-600">
              <span className="text-base flex-shrink-0">📍</span>
              <span className="font-medium">{event.venue}</span>
            </div>
            <div className="flex items-start gap-2 text-gray-600">
              <span className="text-base flex-shrink-0">📅</span>
              <span className="font-medium">{formatDateTime(event.event_datetime)}</span>
            </div>
          </div>

          {/* Seats progress bar */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-gray-600 mb-1.5">
              <span>Seats Available</span>
              <span className={`${isLowStock ? 'text-rose-600' : 'text-emerald-600'}`}>
                {event.seats_available} left
              </span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isLowStock ? 'bg-gradient-to-r from-rose-400 to-red-500' : 'bg-gradient-to-r from-emerald-400 to-teal-500'
                }`}
                style={{ width: `${seatPercent}%` }}
              />
            </div>
          </div>

          {/* Book button */}
          <Button
            size="md"
            className="w-full"
            disabled={!canBook}
            onClick={() => setShowModal(true)}
          >
            {event.is_sold_out ? '❌ Sold Out' : event.is_past ? '⏰ Event Ended' : '🎟️ Book Now'}
          </Button>
        </div>
      </div>

      {/* Booking modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={`Book ${event.name}`}>
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-xl p-4 border border-violet-100">
            <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider mb-1">Event</p>
            <p className="font-bold text-gray-900">{event.name}</p>
            <p className="text-sm text-gray-600 mt-1">{formatDateTime(event.event_datetime)}</p>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-2">Number of tickets</label>
            <input
              type="number"
              min={1}
              max={event.seats_available}
              value={tickets}
              onChange={(e) => setTickets(Math.min(Math.max(1, Number(e.target.value)), event.seats_available))}
              className="w-full rounded-xl border-2 border-violet-200 bg-violet-50/50 px-4 py-3 text-lg font-bold text-center focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            <p className="text-xs text-gray-500 mt-1.5">Max {event.seats_available} tickets available</p>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-gray-600">Price per ticket</span>
              <span className="font-semibold text-gray-900">{formatCurrency(event.ticket_price)}</span>
            </div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-600">Quantity</span>
              <span className="font-semibold text-gray-900">× {tickets}</span>
            </div>
            <div className="border-t border-gray-200 pt-2 flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900">Total</span>
              <span className="text-2xl font-extrabold bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
                {formatCurrency(event.ticket_price * tickets)}
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" size="lg" onClick={() => setShowModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button size="lg" onClick={handleBook} loading={loading} className="flex-1">
              Confirm Booking
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
