import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Heart, MapPin, Mountain, ShieldCheck, Utensils } from 'lucide-react';
import { DEMO_DESTINATIONS, DEMO_EXPERIENCES, DEMO_HOMESTAYS } from '../data/sampleCatalog';
import {
  fetchActiveExperiences,
  fetchDestinations,
  fetchPublishedHomestays,
  fetchUserFavorites,
  toggleFavoriteItem,
} from '../services/firestoreService';
import { Destination, Experience, Homestay } from '../types';
import { HomestayCard } from '../components/HomestayCard';
import { ImageWithFallback } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function DestinationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [destination, setDestination] = useState<Destination | null>(
    () => DEMO_DESTINATIONS.find((d) => d.slug === slug) || null,
  );
  const [homestays, setHomestays] = useState<Homestay[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    fetchDestinations()
      .then((live) => {
        const match = live.find((d) => d.slug === slug) || DEMO_DESTINATIONS.find((d) => d.slug === slug) || null;
        setDestination(match);
      })
      .catch(() => {});

    fetchPublishedHomestays()
      .then((live) => {
        const merged = [...live];
        for (const demo of DEMO_HOMESTAYS) {
          if (!merged.some((item) => item.id === demo.id)) merged.push(demo);
        }
        setHomestays(
          merged.filter(
            (h) =>
              h.regionSlug === slug ||
              h.village.toLowerCase().includes((slug || '').replace(/-/g, ' ')) ||
              (destination && h.state === destination.state && h.village.toLowerCase().includes(destination.name.toLowerCase().split(' ')[0])),
          ),
        );
      })
      .catch(() => {
        setHomestays(
          DEMO_HOMESTAYS.filter((h) => h.regionSlug === slug),
        );
      });

    fetchActiveExperiences()
      .then((live) => {
        const merged = [...live];
        for (const demo of DEMO_EXPERIENCES) {
          if (!merged.some((item) => item.id === demo.id)) merged.push(demo);
        }
        setExperiences(
          merged.filter((e) =>
            e.village.toLowerCase().includes((slug || '').split('-')[0]),
          ),
        );
      })
      .catch(() => {
        setExperiences(
          DEMO_EXPERIENCES.filter((e) => e.village.toLowerCase().includes((slug || '').split('-')[0])),
        );
      });
  }, [slug]);

  useEffect(() => {
    if (!user || !isEmailVerified || !destination) return;
    fetchUserFavorites(user.uid)
      .then((favs) => {
        setIsSaved(favs.some((f) => f.itemType === 'destination' && f.itemId === destination.slug));
      })
      .catch(() => {});
  }, [user, isEmailVerified, destination]);

  if (!destination) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1E2420]">Destination Not Found</h1>
        <Link to="/destinations" className="mt-4 inline-block text-sm font-medium text-[#1B4332] hover:underline">
          Return to all Himalayan destinations
        </Link>
      </div>
    );
  }

  const handleToggleSave = async () => {
    if (!user || !isEmailVerified) {
      showToast('Sign in required', 'Sign in with a verified account to save destinations.', 'info');
      navigate('/auth');
      return;
    }
    const next = await toggleFavoriteItem({
      itemType: 'destination',
      itemId: destination.slug,
      title: destination.name,
      subtitle: `${destination.state} · ${destination.altitude || ''}`,
      imageUrl: destination.imageUrl,
      currentlySaved: isSaved,
    });
    setIsSaved(next);
    showToast(next ? 'Destination saved' : 'Removed from wishlist', destination.name, 'success');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <Link to="/destinations" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A524D] hover:text-[#1E2420]">
        <ArrowLeft className="h-3.5 w-3.5" />
        All Destinations
      </Link>

      {/* Hero Header */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#E2DDD3] bg-[#EFECE6]">
          <ImageWithFallback
            src={destination.imageUrl}
            alt={`${destination.name}, ${destination.state}`}
            fallbackTitle={destination.name}
            className="h-full w-full object-cover min-h-[320px] max-h-[460px]"
          />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E2DDD3] bg-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#6B736E]">
              <span>{destination.state} · {destination.region}</span>
              <button
                type="button"
                onClick={handleToggleSave}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2C332F] hover:text-[#B85A3A]"
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#B85A3A] text-[#B85A3A]' : ''}`} />
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420]">
              {destination.name}
            </h1>
            <p className="mt-4 text-sm text-[#4A524D] leading-relaxed">{destination.introduction}</p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2DDD3] space-y-2.5 text-xs text-[#2C332F]">
            {destination.altitude && (
              <div className="flex items-center gap-2">
                <Mountain className="h-4 w-4 text-[#5C4033]" />
                <span>Elevation: <strong className="tabular-nums">{destination.altitude}</strong></span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#5C4033]" />
              <span>Best Season: <strong>{destination.bestTimeToVisit}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Culture, Travel Info & Responsible Tourism */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-[#1E2420]">Local Culture &amp; Cuisine</h2>
          <p className="mt-3 text-sm text-[#4A524D] leading-relaxed">{destination.localCulture}</p>
          {destination.localCuisine && destination.localCuisine.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[#E2DDD3]">
              <p className="text-xs font-semibold text-[#5C4033] flex items-center gap-1.5">
                <Utensils className="h-3.5 w-3.5" />
                Regional Dishes
              </p>
              <p className="mt-1.5 text-xs text-[#2C332F]">{destination.localCuisine.join(' · ')}</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-[#1E2420]">Getting There &amp; Nearby</h2>
          <p className="mt-3 text-sm text-[#4A524D] leading-relaxed">{destination.travelInfo}</p>
          {destination.nearbyAttractions && destination.nearbyAttractions.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[#E2DDD3]">
              <p className="text-xs font-semibold text-[#5C4033] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                Nearby Trails &amp; Places
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-[#2C332F]">
                {destination.nearbyAttractions.map((attr) => (
                  <li key={attr}>• {attr}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2DDD3] bg-[#EFECE6]/60 p-6">
          <h2 className="font-display text-xl font-semibold text-[#1E2420] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
            Responsible Visiting
          </h2>
          <p className="mt-3 text-sm text-[#4A524D] leading-relaxed">{destination.responsibleTourism}</p>
        </div>
      </div>

      {/* Homestays in this Destination */}
      <section className="mt-14">
        <div className="flex items-center justify-between border-b border-[#E2DDD3] pb-3">
          <h2 className="font-display text-2xl font-semibold text-[#1E2420]">
            Homestays in {destination.name}
          </h2>
          <Link to={`/homestays?state=${encodeURIComponent(destination.state)}`} className="text-xs font-medium text-[#1B4332] hover:underline">
            Explore all in {destination.state}
          </Link>
        </div>

        {homestays.length === 0 ? (
          <div className="mt-6 rounded-xl border border-[#E2DDD3] bg-white p-8 text-center">
            <p className="text-sm text-[#4A524D]">
              More village families in {destination.name} are joining soon. Browse nearby homestays across {destination.state}.
            </p>
            <Link
              to={`/homestays?state=${encodeURIComponent(destination.state)}`}
              className="mt-4 inline-block px-4 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg"
            >
              Browse {destination.state} Homestays
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {homestays.map((h) => (
              <HomestayCard key={h.id} homestay={h} />
            ))}
          </div>
        )}
      </section>

      {/* Experiences in this Destination */}
      {experiences.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-[#1E2420] border-b border-[#E2DDD3] pb-3">
            Cultural Experiences Near {destination.name}
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {experiences.map((exp) => (
              <div key={exp.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#6B736E]">{exp.category} · {exp.duration}</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-[#1E2420]">{exp.title}</h3>
                  <p className="mt-2 text-sm text-[#4A524D]">{exp.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between text-xs">
                  <span className="font-semibold tabular-nums">₹{exp.pricePerPerson} / person</span>
                  <Link to="/experiences" className="text-[#1B4332] font-medium hover:underline">
                    View experience details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
