import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Utensils } from 'lucide-react';
import { DEMO_HOMESTAYS, HIMALAYAN_CUISINE, IMG_THALI } from '../data/sampleCatalog';
import { fetchPublishedHomestays } from '../services/firestoreService';
import { Homestay } from '../types';
import { ImageWithFallback } from '../components/ui/Primitives';

export function CuisinePage() {
  const [stateFilter, setStateFilter] = useState<'all' | 'Uttarakhand' | 'Himachal Pradesh'>('all');
  const [homestays, setHomestays] = useState<Homestay[]>(DEMO_HOMESTAYS);

  useEffect(() => {
    fetchPublishedHomestays()
      .then((live) => {
        if (live.length === 0) return;
        const merged = [...live];
        for (const demo of DEMO_HOMESTAYS) {
          if (!merged.some((item) => item.id === demo.id)) merged.push(demo);
        }
        setHomestays(merged);
      })
      .catch(() => {});
  }, []);

  const filteredDishes = HIMALAYAN_CUISINE.filter(
    (d) => stateFilter === 'all' || d.state === stateFilter,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Editorial Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#E2DDD3] pb-12">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
            Local Food &amp; Cuisine
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold text-[#1E2420] text-balance">
            Hearth-Cooked Flavours of Uttarakhand &amp; Himachal
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#4A524D] leading-relaxed">
            Himalayan village kitchens follow the mountain calendar—slow-simmering iron-rich greens, soaking hill lentils, and steaming fermented wheat breads over wood embers.
          </p>
          <p className="mt-3 text-xs text-[#6B736E]">
            Transparency note: Sample dish guides below reflect regional heritage. Homestays are linked only where the host has explicitly confirmed serving that dish in their meal plan.
          </p>
        </div>

        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#E2DDD3] bg-[#EFECE6]">
          <ImageWithFallback
            src={IMG_THALI}
            alt="Traditional Himalayan brass thali featuring Siddu, Kafuli, and red rice"
            className="h-full w-full object-cover min-h-[280px] max-h-[380px]"
          />
        </div>
      </div>

      {/* State Filter */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6]">
          {(['all', 'Uttarakhand', 'Himachal Pradesh'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStateFilter(st)}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                stateFilter === st
                  ? 'bg-white text-[#1E2420] shadow-sm'
                  : 'text-[#4A524D] hover:text-[#1E2420]'
              }`}
            >
              {st === 'all' ? 'All Regional Dishes (11)' : st}
            </button>
          ))}
        </div>
        <Link
          to="/experiences?category=Traditional%20Himalayan%20Cooking"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
        >
          <Utensils className="h-3.5 w-3.5" />
          Browse Hearth Cooking Experiences
        </Link>
      </div>

      {/* Dish Cards */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDishes.map((dish) => {
          const confirmedHomestays = homestays.filter((h) =>
            (h.confirmedDishes || []).some((cd) => cd.toLowerCase() === dish.name.toLowerCase()),
          );

          return (
            <article
              key={dish.id}
              className="rounded-xl border border-[#E2DDD3] bg-white overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#EFECE6] overflow-hidden">
                <ImageWithFallback
                  src={dish.imageUrl}
                  alt={dish.name}
                  fallbackTitle={dish.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#6B736E]">
                  {dish.state} · {dish.region} · Sample Dish Guide
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1E2420]">
                  {dish.name}
                </h2>
                <p className="mt-2.5 text-sm text-[#4A524D] leading-relaxed">
                  {dish.description}
                </p>
                <p className="mt-3 text-xs text-[#5C4033] leading-relaxed">
                  {dish.culturalNote}
                </p>

                <div className="mt-4 pt-3 border-t border-[#E2DDD3]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B736E]">
                    Key Ingredients
                  </p>
                  <p className="mt-1 text-xs text-[#2C332F]">{dish.ingredients.join(' · ')}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex-1 flex flex-col justify-end">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B736E] mb-2">
                    Host-Confirmed Stays Offering {dish.name}
                  </p>
                  {confirmedHomestays.length === 0 ? (
                    <p className="text-xs text-[#6B736E]">
                      Ask hosts when requesting a stay; availability depends on season.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {confirmedHomestays.slice(0, 2).map((hs) => (
                        <Link
                          key={hs.id}
                          to={`/homestays/${hs.id}`}
                          className="flex items-center justify-between text-xs font-medium text-[#1B4332] hover:underline"
                        >
                          <span className="truncate">
                            {hs.homestayName} ({hs.village})
                            {hs.mealPlanType === 'included' ? ' · Meals Included' : ' · Add-on Meal'}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
