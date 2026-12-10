import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, HeartHandshake, MapPin, Search, ShieldCheck, Users, Utensils } from 'lucide-react';
import {
  DEMO_DESTINATIONS,
  DEMO_EXPERIENCES,
  DEMO_HOMESTAYS,
  IMG_HERO,
  IMG_THALI,
  SAMPLE_TESTIMONIALS,
} from '../data/sampleCatalog';
import { fetchPublishedHomestays, fetchUserFavorites, toggleFavoriteItem } from '../services/firestoreService';
import { Homestay } from '../types';
import { HomestayCard } from '../components/HomestayCard';
import { ImageWithFallback } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function HomePage() {
  const navigate = useNavigate();
  const { user, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [destinationQuery, setDestinationQuery] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(2);

  const [homestays, setHomestays] = useState<Homestay[]>(DEMO_HOMESTAYS.slice(0, 6));
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    fetchPublishedHomestays()
      .then((live) => {
        if (!active || live.length === 0) return;
        const merged = [...live];
        for (const demo of DEMO_HOMESTAYS) {
          if (!merged.some((item) => item.id === demo.id)) merged.push(demo);
        }
        setHomestays(merged.slice(0, 6));
      })
      .catch(() => {
        // Keep demonstration catalog on error
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user || !isEmailVerified) {
      setSavedIds(new Set());
      return;
    }
    fetchUserFavorites(user.uid)
      .then((favs) => {
        setSavedIds(new Set(favs.filter((f) => f.itemType === 'homestay').map((f) => f.itemId)));
      })
      .catch(() => {});
  }, [user, isEmailVerified]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (destinationQuery.trim()) params.set('q', destinationQuery.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    params.set('guests', String(guests));
    navigate(`/homestays?${params.toString()}`);
  };

  const handleToggleSave = async (h: Homestay) => {
    if (!user || !isEmailVerified) {
      showToast('Sign in required', 'Sign in with a verified account to save homestays to your wishlist.', 'info');
      navigate('/auth');
      return;
    }
    const currentlySaved = savedIds.has(h.id);
    const next = await toggleFavoriteItem({
      itemType: 'homestay',
      itemId: h.id,
      title: h.homestayName,
      subtitle: `${h.village}, ${h.state}`,
      imageUrl: h.images?.[0],
      currentlySaved,
    });
    setSavedIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(h.id);
      else copy.delete(h.id);
      return copy;
    });
    showToast(next ? 'Saved to wishlist' : 'Removed from wishlist', h.homestayName, 'success');
  };

  const uttarakhandHighlights = DEMO_DESTINATIONS.filter((d) => d.state === 'Uttarakhand').slice(0, 4);
  const himachalHighlights = DEMO_DESTINATIONS.filter((d) => d.state === 'Himachal Pradesh').slice(0, 4);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#1E2420]">
        <div className="absolute inset-0">
          <ImageWithFallback
            src={IMG_HERO}
            alt="Traditional stone and timber Himalayan village homestay overlooking snow-capped peaks in Uttarakhand"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/30" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wider uppercase text-[#EFECE6]/90">
              Uttarakhand &amp; Himachal Pradesh · Village Homestay Collective
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.08] text-balance">
              Experience the Himalayas. Live Like a Local.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#F9F8F5]/90 leading-relaxed max-w-2xl">
              Stay with Himalayan families, discover mountain traditions, enjoy homemade local cuisine, and experience the beauty of everyday village life.
            </p>
          </div>

          {/* Integrated Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-10 rounded-xl bg-white p-3 sm:p-4 shadow-xl border border-[#E2DDD3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
          >
            <div className="lg:col-span-4 flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F9F8F5] border border-[#E2DDD3]">
              <Search className="h-4 w-4 text-[#5C4033] shrink-0" />
              <div className="flex-1 min-w-0">
                <label htmlFor="hero-dest" className="block text-[11px] font-semibold uppercase tracking-wide text-[#6B736E]">
                  Destination or Village
                </label>
                <input
                  id="hero-dest"
                  type="text"
                  value={destinationQuery}
                  onChange={(e) => setDestinationQuery(e.target.value)}
                  placeholder="Munsiyari, Tirthan, Spiti, Jibhi..."
                  className="w-full bg-transparent text-sm text-[#1E2420] placeholder:text-[#8A918C] focus:outline-none"
                />
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9F8F5] border border-[#E2DDD3]">
              <Calendar className="h-4 w-4 text-[#5C4033] shrink-0" />
              <div className="flex-1 min-w-0">
                <label htmlFor="hero-checkin" className="block text-[11px] font-semibold uppercase tracking-wide text-[#6B736E]">
                  Check-in
                </label>
                <input
                  id="hero-checkin"
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full bg-transparent text-sm text-[#1E2420] focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9F8F5] border border-[#E2DDD3]">
              <Calendar className="h-4 w-4 text-[#5C4033] shrink-0" />
              <div className="flex-1 min-w-0">
                <label htmlFor="hero-checkout" className="block text-[11px] font-semibold uppercase tracking-wide text-[#6B736E]">
                  Check-out
                </label>
                <input
                  id="hero-checkout"
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full bg-transparent text-sm text-[#1E2420] focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F9F8F5] border border-[#E2DDD3]">
              <Users className="h-4 w-4 text-[#5C4033] shrink-0" />
              <div className="flex-1 min-w-0">
                <label htmlFor="hero-guests" className="block text-[11px] font-semibold uppercase tracking-wide text-[#6B736E]">
                  Guests
                </label>
                <select
                  id="hero-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full bg-transparent text-sm text-[#1E2420] focus:outline-none tabular-nums"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full h-full min-h-[48px] px-5 py-3 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Explore Homestays
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Himalayan Destinations */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Featured Destinations
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
              Villages Across Uttarakhand &amp; Himachal Pradesh
            </h2>
          </div>
          <Link
            to="/destinations"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4332] hover:underline whitespace-nowrap"
          >
            View all 14 mountain destinations
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Uttarakhand */}
          <div>
            <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#1E2420]">Uttarakhand</h3>
              <span className="text-xs text-[#6B736E]">Kumaon · Garhwal · Jaunsar-Bawar</span>
            </div>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {uttarakhandHighlights.map((dest) => (
                <Link
                  key={dest.slug}
                  to={`/destinations/${dest.slug}`}
                  className="group rounded-xl border border-[#E2DDD3] bg-white overflow-hidden hover:border-[#1B4332]/40 transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFECE6]">
                    <ImageWithFallback
                      src={dest.imageUrl}
                      alt={`${dest.name}, ${dest.state}`}
                      fallbackTitle={dest.name}
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#6B736E]">{dest.region} · {dest.altitude}</p>
                    <h4 className="mt-1 font-display text-lg font-semibold text-[#1E2420] group-hover:text-[#1B4332]">
                      {dest.name}
                    </h4>
                    <p className="mt-1 text-xs text-[#4A524D] line-clamp-2">{dest.introduction}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Himachal Pradesh */}
          <div>
            <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#1E2420]">Himachal Pradesh</h3>
              <span className="text-xs text-[#6B736E]">Tirthan · Jibhi · Spiti · Kinnaur</span>
            </div>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {himachalHighlights.map((dest) => (
                <Link
                  key={dest.slug}
                  to={`/destinations/${dest.slug}`}
                  className="group rounded-xl border border-[#E2DDD3] bg-white overflow-hidden hover:border-[#1B4332]/40 transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFECE6]">
                    <ImageWithFallback
                      src={dest.imageUrl}
                      alt={`${dest.name}, ${dest.state}`}
                      fallbackTitle={dest.name}
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#6B736E]">{dest.region} · {dest.altitude}</p>
                    <h4 className="mt-1 font-display text-lg font-semibold text-[#1E2420] group-hover:text-[#1B4332]">
                      {dest.name}
                    </h4>
                    <p className="mt-1 text-xs text-[#4A524D] line-clamp-2">{dest.introduction}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Village Homestays — Editorial Story Block */}
      <section className="border-y border-[#E2DDD3] bg-[#EFECE6]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
                  Why Village Homestays
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
                  Not a hotel corridor. A family table in the mountains.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[#4A524D] leading-relaxed">
                  Every stay directly strengthens rural Himalayan households, keeps heritage stone-and-timber architecture alive, and connects travellers with slow seasonal living.
                </p>
              </div>

              <div className="mt-8 space-y-5 border-t border-[#E2DDD3] pt-6">
                <div className="flex items-start gap-3">
                  <HeartHandshake className="h-5 w-5 text-[#1B4332] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E2420]">Stay with local families</h3>
                    <p className="text-xs text-[#4A524D] mt-0.5">Live under the same cedar roof, share morning tea on the veranda, and learn village rhythms firsthand.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Utensils className="h-5 w-5 text-[#1B4332] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E2420]">Enjoy authentic homemade food</h3>
                    <p className="text-xs text-[#4A524D] mt-0.5">Savour Kafuli, Mandua Roti, Siddu, and Pahadi Rajma cooked with terrace-grown grains and wild mountain herbs.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Compass className="h-5 w-5 text-[#1B4332] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E2420]">Support rural communities &amp; explore offbeat valleys</h3>
                    <p className="text-xs text-[#4A524D] mt-0.5">Transparent host-first arrangements preserve mountain ecology and keep tourism revenue inside the village.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl overflow-hidden border border-[#E2DDD3] bg-white">
                <ImageWithFallback
                  src={IMG_THALI}
                  alt="Authentic Himalayan brass thali with Siddu, Kafuli, and red rice"
                  className="h-full w-full object-cover min-h-[260px]"
                />
              </div>
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-6 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
                    Himalayan Cuisine
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-[#1E2420]">
                    From Wood-Fire Hearths to Brass Thalis
                  </h3>
                  <p className="mt-3 text-sm text-[#4A524D] leading-relaxed">
                    Discover regional dishes of Uttarakhand and Himachal Pradesh—and filter homestays where hosts confirm traditional meals are served.
                  </p>
                </div>
                <Link
                  to="/cuisine"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
                >
                  Explore Himalayan Cuisine
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Homestays */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
              Featured Village Stays
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
              Traditional Stone, Mud &amp; Kathkuni Homes
            </h2>
            <p className="mt-2 text-xs text-[#6B736E]">
              Sample demonstration listings are clearly marked alongside community host properties.
            </p>
          </div>
          <Link
            to="/homestays"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4332] hover:underline whitespace-nowrap"
          >
            Browse all homestays
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {homestays.map((homestay) => (
            <HomestayCard
              key={homestay.id}
              homestay={homestay}
              isSaved={savedIds.has(homestay.id)}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      </section>

      {/* Authentic Himalayan Experiences */}
      <section className="border-t border-[#E2DDD3] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
                Experiential Tourism
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
                Cultural Experiences Guided by Local Families
              </h2>
            </div>
            <Link
              to="/experiences"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4332] hover:underline whitespace-nowrap"
            >
              View all 12 categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {DEMO_EXPERIENCES.slice(0, 4).map((exp) => (
              <Link
                key={exp.id}
                to={`/experiences?category=${encodeURIComponent(exp.category)}`}
                className="group rounded-xl border border-[#E2DDD3] bg-[#F9F8F5] overflow-hidden hover:border-[#1B4332]/40 transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EFECE6]">
                  <ImageWithFallback
                    src={exp.imageUrl}
                    alt={exp.title}
                    fallbackTitle={exp.title}
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-xs text-[#6B736E] truncate">{exp.category}</p>
                  <h3 className="mt-1 font-display text-base font-semibold text-[#1E2420] group-hover:text-[#1B4332] line-clamp-2">
                    {exp.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#4A524D] flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#5C4033]" />
                    {exp.village}, {exp.state}
                  </p>
                  <div className="mt-auto pt-3 flex items-center justify-between text-xs text-[#2C332F] tabular-nums">
                    <span>{exp.duration}</span>
                    <span className="font-semibold">₹{exp.pricePerPerson} / person</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Become a Host + Testimonials */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="rounded-xl border border-[#E2DDD3] bg-[#1B4332] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#EFECE6]/80">
              For Himalayan Families
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-balance">
              Share your mountain home, hearth, and traditions with respectful travellers.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#F9F8F5]/85 max-w-2xl leading-relaxed">
              Manage room availability, set your own pricing, approve every booking request, and offer voluntary cultural experiences directly from a simple host dashboard.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
            <Link
              to="/become-a-host"
              className="px-6 py-3 rounded-lg bg-white text-[#1B4332] text-sm font-semibold hover:bg-[#F9F8F5] transition-colors text-center whitespace-nowrap"
            >
              Become a Host
            </Link>
            <Link
              to="/our-story"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#EFECE6] hover:underline whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4" />
              Read our Trust &amp; Verification Charter
            </Link>
          </div>
        </div>

        {/* Guest Testimonials */}
        <div className="mt-16">
          <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#1E2420]">
              Traveller Reflections
            </h2>
            <span className="text-xs text-[#6B736E]">Sample guest reflections</span>
          </div>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <blockquote
                key={item.name}
                className="rounded-xl border border-[#E2DDD3] bg-white p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-[#2C332F] leading-relaxed">“{item.quote}”</p>
                <footer className="mt-5 pt-4 border-t border-[#E2DDD3]">
                  <p className="text-sm font-semibold text-[#1E2420]">{item.name}</p>
                  <p className="text-xs text-[#6B736E] mt-0.5">{item.location}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
