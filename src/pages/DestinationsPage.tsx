import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Mountain } from 'lucide-react';
import { DEMO_DESTINATIONS } from '../data/sampleCatalog';
import { fetchDestinations } from '../services/firestoreService';
import { Destination } from '../types';
import { ImageWithFallback } from '../components/ui/Primitives';

export function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>(DEMO_DESTINATIONS);
  const [stateFilter, setStateFilter] = useState<'all' | 'Uttarakhand' | 'Himachal Pradesh'>('all');
  const [interestFilter, setInterestFilter] = useState<string>('all');

  useEffect(() => {
    fetchDestinations()
      .then((live) => {
        if (live.length === 0) return;
        const merged = [...live];
        for (const d of DEMO_DESTINATIONS) {
          if (!merged.some((item) => item.slug === d.slug)) merged.push(d);
        }
        setDestinations(merged);
      })
      .catch(() => {});
  }, []);

  const interests = useMemo(() => {
    const set = new Set<string>();
    destinations.forEach((d) => d.interests?.forEach((i) => set.add(i)));
    return Array.from(set).sort();
  }, [destinations]);

  const filtered = useMemo(() => {
    return destinations.filter((d) => {
      if (stateFilter !== 'all' && d.state !== stateFilter) return false;
      if (interestFilter !== 'all' && !(d.interests || []).includes(interestFilter)) return false;
      return true;
    });
  }, [destinations, stateFilter, interestFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
          Himalayan Village Directory
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
          Explore Valleys by Culture, Season &amp; Interest
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4A524D] leading-relaxed">
          From Kumaon’s rhododendron ridges to Spiti’s solar-warmed mud villages, every destination guide highlights local traditions, best travel windows, and responsible visiting guidance.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-[#E2DDD3] py-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFECE6]">
          {(['all', 'Uttarakhand', 'Himachal Pradesh'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStateFilter(st)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                stateFilter === st
                  ? 'bg-white text-[#1E2420] shadow-sm'
                  : 'text-[#4A524D] hover:text-[#1E2420]'
              }`}
            >
              {st === 'all' ? 'All Regions' : st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#5C4033]" />
          <select
            value={interestFilter}
            onChange={(e) => setInterestFilter(e.target.value)}
            aria-label="Filter by travel interest"
            className="rounded-lg border border-[#E2DDD3] bg-white px-3 py-2 text-xs font-medium text-[#1E2420] focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Interests</option>
            {interests.map((interest) => (
              <option key={interest} value={interest}>{interest}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((dest) => (
          <Link
            key={dest.slug}
            to={`/destinations/${dest.slug}`}
            className="group rounded-xl border border-[#E2DDD3] bg-white overflow-hidden hover:border-[#1B4332]/40 transition-colors flex flex-col"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[#EFECE6]">
              <ImageWithFallback
                src={dest.imageUrl}
                alt={`${dest.name}, ${dest.state}`}
                fallbackTitle={dest.name}
                className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between text-xs text-[#6B736E]">
                <span>{dest.state}</span>
                {dest.altitude && (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Mountain className="h-3.5 w-3.5" />
                    {dest.altitude}
                  </span>
                )}
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold text-[#1E2420] group-hover:text-[#1B4332]">
                {dest.name}
              </h2>
              <p className="mt-2 text-sm text-[#4A524D] line-clamp-3 leading-relaxed flex-1">
                {dest.introduction}
              </p>
              <div className="mt-4 pt-4 border-t border-[#E2DDD3] flex items-center justify-between text-xs">
                <span className="text-[#6B736E] truncate max-w-[65%]">{dest.bestTimeToVisit}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#1B4332]">
                  Explore
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
