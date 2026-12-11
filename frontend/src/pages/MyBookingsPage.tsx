import { useState } from 'react';
import type { Booking } from '../types';
import { bookingsApi } from '../api/bookings';
import { Button } from '../components/ui/Button';
import { formatCurrency, formatDateTime, categoryIcon } from '../utils/format';
import { useToast } from '../context/ToastContext';
import { usePolling } from '../hooks/usePolling';

export function MyBookingsPage() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
    } finally {
      setLoading(false);
    }
  };

  // Poll every 5 seconds so status updates (from other devices/tabs) appear live
  usePolling(load, 5000);

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Cancel this booking? This cannot be undone.')) return;
    setCancelling(bookingId);
    try {
      await bookingsApi.cancel(bookingId);
      toast.success('Booking cancelled. Your seats have been released.');
      await load();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Cancellation failed');
    } finally {
      setCancelling(null);
    }
  };

  const isCancellable = (b: Booking) =>
    b.status === 'confirmed' && new Date(b.event_datetime) > new Date();

  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const cancelled = bookings.filter((b) => b.status === 'cancelled');

  return (
    <div className="min-h-screen bg-gray-50/80">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 text-white py-14 px-4">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-black">My Bookings</h1>
          <p className="mt-2 text-indigo-200 font-medium">Your tickets and booking history</p>

          {/* Stats pills */}
          {!loading && (
            <div className="mt-5 flex gap-3 flex-wrap">
              <div className="bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-semibold border border-white/20">
                🎟️ {confirmed.length} active booking{confirmed.length !== 1 ? 's' : ''}
              </div>
              {cancelled.length > 0 && (
                <div className="bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-medium border border-white/10 text-indigo-200">
                  {cancelled.length} cancelled
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10">
        {loading ? (
          <div className="space-y-5">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 h-32 animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-violet-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <span className="text-4xl">🎟️</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">No bookings yet</h2>
            <p className="text-gray-400 mt-2 text-sm">When you book tickets, they'll appear here.</p>
            <a href="/events" className="mt-6 inline-block bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl px-6 py-2.5 text-sm font-semibold hover:from-violet-700 hover:to-indigo-700 transition-all">
              Browse Events
            </a>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((booking) => (
              <TicketCard
                key={booking.id}
                booking={booking}
                cancelling={cancelling === booking.id}
                onCancel={() => handleCancel(booking.id)}
                cancellable={isCancellable(booking)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* Individual ticket-style card */
function TicketCard({ booking, cancellable, cancelling, onCancel }: {
  booking: Booking;
  cancellable: boolean;
  cancelling: boolean;
  onCancel: () => void;
}) {
  const isConfirmed = booking.status === 'confirmed';

  return (
    <div className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-opacity ${!isConfirmed ? 'opacity-60 border-gray-100' : 'border-violet-100 hover:shadow-md'}`}>
      <div className="flex flex-col sm:flex-row">
        {/* Left colored strip */}
        <div className={`sm:w-3 flex-shrink-0 ${isConfirmed ? 'bg-gradient-to-b from-violet-500 to-indigo-600' : 'bg-gray-300'}`} />

        {/* Content */}
        <div className="flex-1 p-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            {/* Event info */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-gray-900">{booking.event_name}</h3>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isConfirmed
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    : 'bg-gray-100 text-gray-500 border border-gray-200'
                }`}>
                  {isConfirmed ? '✓ Confirmed' : '✗ Cancelled'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mt-3">
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <span>📍</span>
                  <span>{booking.event_venue}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <span>📅</span>
                  <span>{formatDateTime(booking.event_datetime)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <span>🎟️</span>
                  <span className="font-semibold">{booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-900">
                  <span>💰</span>
                  <span className="font-bold">{formatCurrency(booking.total_price)}</span>
                </div>
              </div>

              <p className="text-xs text-gray-400 mt-3">
                Booked {formatDateTime(booking.booked_at)}
              </p>
            </div>

            {/* Right side — ticket stub look */}
            <div className="sm:pl-5 sm:border-l sm:border-dashed sm:border-gray-200 flex flex-row sm:flex-col items-center sm:items-center gap-3 sm:min-w-[100px]">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${isConfirmed ? 'bg-violet-100' : 'bg-gray-100'}`}>
                🎟️
              </div>
              {cancellable && (
                <Button
                  variant="danger"
                  size="xs"
                  loading={cancelling}
                  onClick={onCancel}
                  className="whitespace-nowrap"
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
