import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Database, Filter, RotateCcw, Search } from 'lucide-react';
import { DEMO_EXPERIENCES, DEMO_HOMESTAYS } from '../data/sampleCatalog';
import {
  fetchPublishedHomestays,
  fetchUserFavorites,
  isDemoCatalogSeeded,
  seedDemoCatalogAdmin,
  toggleFavoriteItem,
} from '../services/firestoreService';
import {
  EXPERIENCE_CATEGORIES,
  HOMESTAY_CATEGORIES,
  Homestay,
} from '../types';
import { HomestayCard } from '../components/HomestayCard';
import { SkeletonCard } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function HomestaysPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAdmin, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [liveHomestays, setLiveHomestays] = useState<Homestay[]>([]);
  const [seeded, setSeeded] = useState<boolean>(true);
  const [seeding, setSeeding] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  // Filter state
  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [selectedState, setSelectedState] = useState<string>(searchParams.get('state') || 'all');
  const [selectedVillage, setSelectedVillage] = useState<string>(searchParams.get('village') || 'all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [guests, setGuests] = useState<number>(Number(searchParams.get('guests')) || 1);
  const [maxPrice, setMaxPrice] = useState<number>(6000);
  const [roomType, setRoomType] = useState<string>('all');
  const [foodOnly, setFoodOnly] = useState<boolean>(false);
  const [facilityFilter, setFacilityFilter] = useState<string>('all');
  const [experienceCategory, setExperienceCategory] = useState<string>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');

  const loadData = async () => {
    setLoading(true);
    try {
      const [live, alreadySeeded] = await Promise.all([
        fetchPublishedHomestays(),
        isDemoCatalogSeeded(),
      ]);
      setLiveHomestays(live);
      setSeeded(alreadySeeded || live.length > 0);
    } catch {
      // Fallback to demo catalog
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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

  const allHomestays = useMemo(() => {
    const merged = [...liveHomestays];
    for (const demo of DEMO_HOMESTAYS) {
      if (!merged.some((item) => item.id === demo.id)) {
        merged.push(demo);
      }
    }
    return merged;
  }, [liveHomestays]);

  const uniqueVillages = useMemo(() => {
    const set = new Set(allHomestays.map((h) => h.village));
    return Array.from(set).sort();
  }, [allHomestays]);

  const uniqueFacilities = useMemo(() => {
    const set = new Set<string>();
    allHomestays.forEach((h) => h.facilities?.forEach((f) => set.add(f)));
    return Array.from(set).sort();
  }, [allHomestays]);

  const filteredHomestays = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const result = allHomestays.filter((h) => {
      if (selectedState !== 'all' && h.state !== selectedState) return false;
      if (selectedVillage !== 'all' && h.village !== selectedVillage) return false;
      if (selectedCategory !== 'all' && h.category !== selectedCategory) return false;
      if (guests > 1 && h.maxGuests < guests) return false;
      if (h.pricePerNight > maxPrice) return false;
      if (roomType !== 'all' && !h.roomType.toLowerCase().includes(roomType.toLowerCase())) return false;
      if (foodOnly && !h.traditionalFoodAvailable) return false;
      if (facilityFilter !== 'all' && !(h.facilities || []).includes(facilityFilter)) return false;
      if (minRating > 0 && (h.ratingAvg || 0) < minRating) return false;
      if (checkIn && h.availableFrom && checkIn < h.availableFrom) return false;
      if (checkOut && h.availableTo && checkOut > h.availableTo) return false;
      if (experienceCategory !== 'all') {
        const matchingExp = DEMO_EXPERIENCES.some(
          (e) =>
            e.category === experienceCategory &&
            (e.homestayId === h.id || e.village.toLowerCase().includes(h.village.toLowerCase())),
        );
        if (!matchingExp) return false;
      }
      if (q) {
        const haystack = `${h.homestayName} ${h.village} ${h.district} ${h.state} ${h.hostFamilyName} ${h.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') result.sort((a, b) => a.pricePerNight - b.pricePerNight);
    if (sortBy === 'price_desc') result.sort((a, b) => b.pricePerNight - a.pricePerNight);
    if (sortBy === 'rating') result.sort((a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0));

    return result;
  }, [
    allHomestays,
    queryText,
    selectedState,
    selectedVillage,
    selectedCategory,
    guests,
    maxPrice,
    roomType,
    foodOnly,
    facilityFilter,
    minRating,
    checkIn,
    checkOut,
    experienceCategory,
    sortBy,
  ]);

  const handleReset = () => {
    setQueryText('');
    setSelectedState('all');
    setSelectedVillage('all');
    setSelectedCategory('all');
    setGuests(1);
    setMaxPrice(6000);
    setRoomType('all');
    setFoodOnly(false);
    setFacilityFilter('all');
    setExperienceCategory('all');
    setMinRating(0);
    setCheckIn('');
    setCheckOut('');
    setSortBy('featured');
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const count = await seedDemoCatalogAdmin();
      showToast('Sample catalog initialized', `${count} demonstration records saved to Firestore.`, 'success');
      await loadData();
    } catch (err) {
      showToast('Could not seed catalog', err instanceof Error ? err.message : 'Admin permission required.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleSave = async (h: Homestay) => {
    if (!user || !isEmailVerified) {
      showToast('Sign in required', 'Sign in with a verified account to save homestays.', 'info');
      navigate('/auth');
      return;
    }
    const next = await toggleFavoriteItem({
      itemType: 'homestay',
      itemId: h.id,
      title: h.homestayName,
      subtitle: `${h.village}, ${h.state}`,
      imageUrl: h.images?.[0],
      currentlySaved: savedIds.has(h.id),
    });
    setSavedIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(h.id);
      else copy.delete(h.id);
      return copy;
    });
    showToast(next ? 'Saved to wishlist' : 'Removed from wishlist', h.homestayName, 'success');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
            Discover Village Homestays
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420]">
            Himalayan Family Homes
          </h1>
          <p className="mt-2 text-sm text-[#4A524D]">
            Filter by valley, guest capacity, homemade food availability, and cultural experiences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && !seeded && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDemo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5C4033] text-white text-xs font-medium hover:bg-[#493227] transition-colors whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5" />
              {seeding ? 'Initializing...' : 'Initialize Live Sample Catalog'}
            </button>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort homestays"
            className="rounded-lg border border-[#E2DDD3] bg-white px-3 py-2 text-xs font-medium text-[#1E2420] focus:border-[#1B4332] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 space-y-5 rounded-xl border border-[#E2DDD3] bg-white p-5 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1E2420] flex items-center gap-2">
              <Filter className="h-4 w-4 text-[#1B4332]" />
              Refine Search
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5C4033] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Search destination or host</label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#6B736E] absolute left-3 top-3" />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Sarmoli, Siddu, Tirthan..."
                className="w-full rounded-lg border border-[#E2DDD3] pl-8 pr-3 py-2 text-xs focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">State</label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">All Himalayan States</option>
              <option value="Uttarakhand">Uttarakhand</option>
              <option value="Himachal Pradesh">Himachal Pradesh</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Village</label>
            <select
              value={selectedVillage}
              onChange={(e) => setSelectedVillage(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">All Villages</option>
              {uniqueVillages.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Homestay Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {HOMESTAY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Check-in</label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full rounded-lg border border-[#E2DDD3] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Check-out</label>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full rounded-lg border border-[#E2DDD3] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">
              Minimum Guests: <span className="tabular-nums font-semibold">{guests}</span>
            </label>
            <input
              type="range"
              min={1}
              max={8}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full accent-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">
              Max Price / Night: <span className="tabular-nums font-semibold">₹{maxPrice.toLocaleString('en-IN')}</span>
            </label>
            <input
              type="range"
              min={1000}
              max={6000}
              step={250}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Room Type</label>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">Any Room Type</option>
              <option value="Double">Private Double Room</option>
              <option value="Suite">Balcony Suite</option>
              <option value="Family">Family Room</option>
              <option value="Mud">Traditional Mud Room</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Facilities</label>
            <select
              value={facilityFilter}
              onChange={(e) => setFacilityFilter(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">Any Facility</option>
              {uniqueFacilities.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Cultural Experience</label>
            <select
              value={experienceCategory}
              onChange={(e) => setExperienceCategory(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">All Experiences</option>
              {EXPERIENCE_CATEGORIES.map((expCat) => (
                <option key={expCat} value={expCat}>{expCat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
            >
              <option value={0}>Any Rating</option>
              <option value={4.5}>4.5+ Stars</option>
              <option value={4.8}>4.8+ Stars</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#2C332F] pt-1">
            <input
              type="checkbox"
              checked={foodOnly}
              onChange={(e) => setFoodOnly(e.target.checked)}
              className="rounded border-[#E2DDD3] accent-[#1B4332]"
            />
            Traditional home-cooked food available
          </label>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-[#6B736E]">
            <span className="tabular-nums">
              Showing {filteredHomestays.length} {filteredHomestays.length === 1 ? 'homestay' : 'homestays'}
            </span>
            <span>Sample listings are labeled clearly for demonstration</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : filteredHomestays.length === 0 ? (
            <div className="rounded-xl border border-[#E2DDD3] bg-white p-12 text-center">
              <h3 className="font-display text-xl font-semibold text-[#1E2420]">
                No homestays match these filters
              </h3>
              <p className="mt-2 text-sm text-[#4A524D]">
                Try widening your price limit, guest count, or clearing the village filter.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredHomestays.map((h) => (
                <HomestayCard
                  key={h.id}
                  homestay={h}
                  isSaved={savedIds.has(h.id)}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
