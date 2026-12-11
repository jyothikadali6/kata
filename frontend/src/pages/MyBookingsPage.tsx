import { useEffect, useState } from 'react';
import type { Booking } from '../types';
import { bookingsApi } from '../api/bookings';
import { Button } from '../components/ui/Button';
import { formatCurrency, formatDateTime } from '../utils/format';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Cancel this booking?')) return;
    setCancelling(bookingId);
    try {
      await bookingsApi.cancel(bookingId);
      await load();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Cancellation failed');
    } finally {
      setCancelling(null);
    }
  };

  const isCancellable = (booking: Booking): boolean => {
    if (booking.status === 'cancelled') return false;
    return new Date(booking.event_datetime) > new Date();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white py-12 px-4">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-4xl font-bold">My Bookings</h1>
          <p className="mt-2 text-indigo-200">Your upcoming and past ticket bookings</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-6xl mb-4">📋</p>
            <p className="text-gray-500">You haven't booked any events yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className={`bg-white rounded-2xl shadow-sm border p-6 ${
                  booking.status === 'cancelled' ? 'border-red-100 opacity-70' : 'border-gray-100'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{booking.event_name}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          booking.status === 'confirmed'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm text-gray-600">
                      <span>📍 {booking.event_venue}</span>
                      <span>📅 {formatDateTime(booking.event_datetime)}</span>
                      <span>🎟️ {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}</span>
                      <span>💰 {formatCurrency(booking.total_price)}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Booked on {formatDateTime(booking.booked_at)}
                    </p>
                  </div>
                  {isCancellable(booking) && (
                    <Button
                      variant="danger"
                      size="sm"
                      loading={cancelling === booking.id}
                      onClick={() => handleCancel(booking.id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
