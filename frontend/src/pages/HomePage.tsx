import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      {/* Hero */}
      <section className="pt-24 pb-16 px-4 text-center">
        <div className="mx-auto max-w-3xl">
          <span className="text-7xl block mb-6">🎟️</span>
          <h1 className="text-5xl font-extrabold text-gray-900 tracking-tight">
            Book your next
            <span className="text-indigo-600"> experience</span>
          </h1>
          <p className="mt-6 text-xl text-gray-600">
            Concerts, conferences, sports, and theatre — all in one place.
          </p>
          <div className="mt-10 flex justify-center gap-4">
            {isAuthenticated ? (
              <Link to="/events"><Button size="lg">Browse Events</Button></Link>
            ) : (
              <>
                <Link to="/register"><Button size="lg">Get started free</Button></Link>
                <Link to="/login"><Button size="lg" variant="secondary">Sign in</Button></Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4">
        <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: '🎵', title: 'Concerts', desc: 'From intimate jazz nights to stadium rock' },
            { icon: '🎤', title: 'Conferences', desc: 'Industry-leading talks and workshops' },
            { icon: '⚽', title: 'Sports', desc: 'Live match-day experiences' },
          ].map((f) => (
            <div key={f.title} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center hover:shadow-md transition-shadow">
              <span className="text-5xl block mb-4">{f.icon}</span>
              <h3 className="text-lg font-semibold text-gray-900">{f.title}</h3>
              <p className="text-gray-500 mt-1 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
