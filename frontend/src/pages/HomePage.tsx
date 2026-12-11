import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

const categories = [
  { icon: '🎵', title: 'Concerts', desc: 'From intimate jazz nights to stadium rock shows', color: 'from-purple-500 to-violet-600', bg: 'bg-purple-50 border-purple-100' },
  { icon: '🎤', title: 'Conferences', desc: 'Industry-leading talks and hands-on workshops', color: 'from-blue-500 to-cyan-600', bg: 'bg-blue-50 border-blue-100' },
  { icon: '⚽', title: 'Sports', desc: 'Live match-day atmosphere and stadium energy', color: 'from-green-500 to-emerald-600', bg: 'bg-green-50 border-green-100' },
  { icon: '🎭', title: 'Theatre', desc: 'West End classics and cutting-edge productions', color: 'from-amber-500 to-orange-600', bg: 'bg-amber-50 border-amber-100' },
];

const stats = [
  { number: '50K+', label: 'Happy Customers' },
  { number: '1,200', label: 'Events Listed' },
  { number: '99.9%', label: 'Uptime' },
  { number: '4.9★', label: 'App Rating' },
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-24 px-4">
        {/* Background blobs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-violet-200 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-pulse" />
        <div className="absolute -top-12 right-0 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-48 left-1/2 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30" />

        <div className="relative mx-auto max-w-4xl text-center">
          {/* Pill badge */}
          <div className="inline-flex items-center gap-2 bg-violet-100 text-violet-700 rounded-full px-4 py-1.5 text-sm font-semibold mb-6 border border-violet-200">
            <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
            Live booking — seats updating in real time
          </div>

          <h1 className="text-5xl sm:text-7xl font-black text-gray-900 tracking-tight leading-none mb-6">
            Book your next<br />
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent">
              experience
            </span>
          </h1>

          <p className="text-xl text-gray-500 font-medium max-w-xl mx-auto mb-10">
            Concerts, conferences, sports, theatre — all in one place. Real-time seat availability.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            {isAuthenticated ? (
              <Link to="/events">
                <Button size="lg" className="px-8 shadow-xl shadow-violet-200">
                  🎟️ Browse Events
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/register">
                  <Button size="lg" className="px-8 shadow-xl shadow-violet-200">
                    Get started free
                  </Button>
                </Link>
                <Link to="/login">
                  <Button size="lg" variant="secondary" className="px-8">
                    Sign in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="py-10 px-4 bg-gradient-to-r from-violet-600 to-indigo-700">
        <div className="mx-auto max-w-5xl grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-3xl font-black">{s.number}</p>
              <p className="text-sm font-medium text-indigo-200 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-gray-900">Discover events you'll love</h2>
            <p className="text-gray-500 mt-3">Something for everyone — browse by category</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((c) => (
              <Link to="/events" key={c.title}>
                <div className={`${c.bg} border rounded-2xl p-6 text-center hover:scale-105 hover:shadow-lg transition-all duration-300 cursor-pointer`}>
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${c.color} flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                    <span className="text-3xl">{c.icon}</span>
                  </div>
                  <h3 className="text-base font-bold text-gray-900">{c.title}</h3>
                  <p className="text-gray-500 text-sm mt-1">{c.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      {!isAuthenticated && (
        <section className="py-20 px-4">
          <div className="mx-auto max-w-2xl bg-gradient-to-r from-violet-600 to-indigo-700 rounded-3xl p-10 text-center text-white shadow-2xl shadow-violet-200">
            <h2 className="text-3xl font-black mb-3">Ready to start booking?</h2>
            <p className="text-indigo-200 mb-8">Join thousands of fans. Free account, no credit card needed.</p>
            <Link to="/register">
              <Button size="lg" variant="secondary" className="px-8 bg-white text-violet-700 hover:bg-violet-50">
                Create free account →
              </Button>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
