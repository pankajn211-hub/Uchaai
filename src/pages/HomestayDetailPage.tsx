import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bath,
  Car,
  CheckCircle2,
  Clock,
  Flame,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Users,
  Utensils,
  Wifi,
} from 'lucide-react';
import { DEMO_EXPERIENCES, DEMO_HOMESTAYS } from '../data/sampleCatalog';
import {
  checkBookingConflict,
  createBooking,
  fetchActiveExperiences,
  fetchHomestayById,
  fetchHomestayReviews,
  fetchRoomsByHomestay,
  fetchUserFavorites,
  getOrCreateConversation,
  seedDemoCatalogAdmin,
  submitReport,
  toggleFavoriteItem,
} from '../services/firestoreService';
import { Experience, Homestay, Review, Room } from '../types';
import { ImageWithFallback, RatingSummary } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function HomestayDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, userProfile, isAdmin, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [homestay, setHomestay] = useState<Homestay | null>(null);
  const [isLiveInFirestore, setIsLiveInFirestore] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [isSaved, setIsSaved] = useState(false);

  // Booking form state
  const todayStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const threeDaysStr = new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0];
  const [checkIn, setCheckIn] = useState(todayStr);
  const [checkOut, setCheckOut] = useState(threeDaysStr);
  const [guests, setGuests] = useState(2);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedExpIds, setSelectedExpIds] = useState<string[]>([]);
  const [specialRequests, setSpecialRequests] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate listing details');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const loadHomestay = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const liveDoc = await fetchHomestayById(id).catch(() => null);
      if (liveDoc) {
        setHomestay(liveDoc);
        setIsLiveInFirestore(true);
      } else {
        const demo = DEMO_HOMESTAYS.find((h) => h.id === id) || null;
        setHomestay(demo);
        setIsLiveInFirestore(false);
      }

      const [roomDocs, expDocs, reviewDocs] = await Promise.all([
        fetchRoomsByHomestay(id).catch(() => []),
        fetchActiveExperiences().catch(() => []),
        fetchHomestayReviews(id).catch(() => []),
      ]);
      setRooms(roomDocs);
      if (roomDocs.length > 0) setSelectedRoomId(roomDocs[0].id);

      const mergedExp = [...expDocs];
      for (const de of DEMO_EXPERIENCES) {
        if (!mergedExp.some((item) => item.id === de.id)) mergedExp.push(de);
      }
      setExperiences(mergedExp);
      setReviews(reviewDocs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomestay();
  }, [id]);

  useEffect(() => {
    if (!user || !isEmailVerified || !id) return;
    fetchUserFavorites(user.uid)
      .then((favs) => {
        setIsSaved(favs.some((f) => f.itemType === 'homestay' && f.itemId === id));
      })
      .catch(() => {});
  }, [user, isEmailVerified, id]);

  const galleryImages = useMemo(() => {
    if (!homestay) return [];
    const combined = [...(homestay.images || []), ...(homestay.roomImages || [])].filter(Boolean);
    return Array.from(new Set(combined));
  }, [homestay]);

  const relatedExperiences = useMemo(() => {
    if (!homestay) return [];
    return experiences.filter(
      (e) =>
        e.homestayId === homestay.id ||
        e.hostId === homestay.hostId ||
        e.village.toLowerCase().includes(homestay.village.toLowerCase().split(' ')[0]),
    );
  }, [experiences, homestay]);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);
  const nightlyRate = selectedRoom ? selectedRoom.pricePerNight : homestay?.pricePerNight || 0;

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 1;
    const diff = (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000;
    return diff >= 1 ? Math.round(diff) : 0;
  }, [checkIn, checkOut]);

  const experiencesTotal = useMemo(() => {
    return relatedExperiences
      .filter((e) => selectedExpIds.includes(e.id))
      .reduce((sum, e) => sum + e.pricePerPerson * guests, 0);
  }, [relatedExperiences, selectedExpIds, guests]);

  const baseStayTotal = nights > 0 ? nights * nightlyRate : 0;
  const totalPrice = baseStayTotal + experiencesTotal;

  const reviewStats = useMemo(() => {
    if (reviews.length === 0) return null;
    const avg = (key: keyof Review) =>
      (reviews.reduce((sum, r) => sum + Number(r[key] || 0), 0) / reviews.length).toFixed(1);
    return {
      overall: avg('overallRating'),
      hospitality: avg('hospitality'),
      cleanliness: avg('cleanliness'),
      foodQuality: avg('foodQuality'),
      location: avg('location'),
      culturalExperience: avg('culturalExperience'),
      valueForMoney: avg('valueForMoney'),
    };
  }, [reviews]);

  const handleToggleExp = (expId: string) => {
    setSelectedExpIds((prev) =>
      prev.includes(expId) ? prev.filter((item) => item !== expId) : [...prev, expId],
    );
  };

  const handleToggleSave = async () => {
    if (!homestay) return;
    if (!user || !isEmailVerified) {
      showToast('Sign in required', 'Sign in with a verified account to save homestays.', 'info');
      navigate('/auth');
      return;
    }
    const next = await toggleFavoriteItem({
      itemType: 'homestay',
      itemId: homestay.id,
      title: homestay.homestayName,
      subtitle: `${homestay.village}, ${homestay.state}`,
      imageUrl: homestay.images?.[0],
      currentlySaved: isSaved,
    });
    setIsSaved(next);
    showToast(next ? 'Saved to wishlist' : 'Removed from wishlist', homestay.homestayName, 'success');
  };

  const handleMessageHost = async () => {
    if (!homestay) return;
    if (!user || !isEmailVerified) {
      showToast('Sign in required', 'Sign in with a verified account to message the host.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const travellerName = userProfile?.displayName || user.displayName || 'Traveller';
      await getOrCreateConversation({
        travellerId: user.uid,
        travellerName,
        hostId: homestay.hostId,
        hostName: homestay.hostFamilyName,
        homestayId: homestay.id,
        homestayName: homestay.homestayName,
      });
      navigate('/dashboard?tab=messages');
    } catch (err) {
      showToast('Could not open chat', err instanceof Error ? err.message : 'Please try again.', 'error');
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!homestay) return;
    if (!user) {
      showToast('Sign in required', 'Please sign in to submit a stay request.', 'info');
      navigate('/auth');
      return;
    }
    if (!isEmailVerified) {
      showToast('Verify your email', 'Please verify your email address before requesting a booking.', 'error');
      return;
    }
    if (!isLiveInFirestore) {
      showToast(
        'Sample catalog not yet initialized in Firestore',
        isAdmin
          ? 'Click "Initialize Live Sample Catalog" below to enable live bookings for sample listings.'
          : 'This demonstration listing has not been published to the live database yet. Ask an admin to initialize the sample catalog, or book a live host listing.',
        'info',
      );
      return;
    }
    if (nights < 1) {
      showToast('Invalid dates', 'Check-out date must be at least 1 night after check-in.', 'error');
      return;
    }
    if (guests > (selectedRoom ? selectedRoom.maxGuests : homestay.maxGuests)) {
      showToast('Guest limit exceeded', 'Reduce guest count or choose a larger room.', 'error');
      return;
    }

    setBookingBusy(true);
    try {
      const conflict = await checkBookingConflict(homestay.id, checkIn, checkOut, selectedRoomId || undefined);
      if (conflict) {
        showToast(
          'Date overlap detected',
          'You already have an active or confirmed booking for overlapping dates here.',
          'error',
        );
        return;
      }

      const chosenExpTitles = relatedExperiences
        .filter((e) => selectedExpIds.includes(e.id))
        .map((e) => e.title);

      await createBooking({
        homestayId: homestay.id,
        homestayName: homestay.homestayName,
        village: homestay.village,
        roomId: selectedRoom?.id || '',
        roomName: selectedRoom?.roomName || homestay.roomType,
        hostId: homestay.hostId,
        travellerId: user.uid,
        travellerName: userProfile?.displayName || user.displayName || 'Traveller',
        checkIn,
        checkOut,
        nights,
        guests,
        selectedExperienceIds: selectedExpIds,
        selectedExperienceTitles: chosenExpTitles,
        baseStayTotal,
        experiencesTotal,
        totalPrice,
        specialRequests,
      });

      showToast(
        'Booking request submitted',
        `${homestay.hostFamilyName} will review your request and respond shortly.`,
        'success',
      );
      navigate('/dashboard');
    } catch (err) {
      showToast('Booking failed', err instanceof Error ? err.message : 'Could not submit request.', 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleSeedDemoNow = async () => {
    setBookingBusy(true);
    try {
      await seedDemoCatalogAdmin();
      showToast('Sample catalog initialized in Firestore', 'Live bookings are now active.', 'success');
      await loadHomestay();
    } catch (err) {
      showToast('Seed failed', err instanceof Error ? err.message : 'Admin access required.', 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!homestay || !user || !isEmailVerified) return;
    if (reportDetails.trim().length < 10) {
      showToast('More detail needed', 'Please provide at least 10 characters explaining your concern.', 'error');
      return;
    }
    setReportBusy(true);
    try {
      await submitReport({
        targetType: 'homestay',
        targetId: homestay.id,
        reason: reportReason,
        details: reportDetails,
      });
      showToast('Report submitted', 'Our safety and moderation team will review it promptly.', 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      showToast('Could not submit report', err instanceof Error ? err.message : 'Please try again.', 'error');
    } finally {
      setReportBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-96 rounded-xl bg-[#EFECE6] animate-pulse" />
      </div>
    );
  }

  if (!homestay) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1E2420]">Homestay Not Found</h1>
        <Link to="/homestays" className="mt-4 inline-block text-sm font-medium text-[#1B4332] hover:underline">
          Browse all village homestays
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/homestays" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A524D] hover:text-[#1E2420]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Homestays
        </Link>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleToggleSave}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2C332F] hover:text-[#B85A3A]"
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#B85A3A] text-[#B85A3A]' : ''}`} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user || !isEmailVerified) {
                showToast('Sign in required', 'Sign in to report a listing concern.', 'info');
                navigate('/auth');
                return;
              }
              setReportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B736E] hover:text-[#B85A3A]"
          >
            <Flag className="h-3.5 w-3.5" />
            Report Concern
          </button>
        </div>
      </div>

      {/* Title Header */}
      <div className="mt-4">
        <p className="text-xs text-[#6B736E]">
          {homestay.category} · {homestay.village}, {homestay.district}, {homestay.state}
          {homestay.isDemo ? ' · Sample Demonstration Listing' : ''}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E2420]">
            {homestay.homestayName}
          </h1>
          <RatingSummary
            rating={reviewStats ? Number(reviewStats.overall) : homestay.ratingAvg}
            count={reviews.length > 0 ? reviews.length : homestay.reviewCount}
          />
        </div>
      </div>

      {/* Image Gallery */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl overflow-hidden border border-[#E2DDD3] bg-[#EFECE6] aspect-[16/10]">
          <ImageWithFallback
            src={galleryImages[activePhotoIdx]}
            alt={homestay.homestayName}
            fallbackTitle={homestay.homestayName}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3">
          {galleryImages.slice(0, 3).map((img, idx) => (
            <button
              key={`${img}_${idx}`}
              type="button"
              onClick={() => setActivePhotoIdx(idx)}
              className={`rounded-xl overflow-hidden border transition-all aspect-[16/9] lg:aspect-[16/8] ${
                activePhotoIdx === idx
                  ? 'border-[#1B4332] ring-2 ring-[#1B4332]/25'
                  : 'border-[#E2DDD3] opacity-80 hover:opacity-100'
              }`}
            >
              <ImageWithFallback
                src={img}
                alt={`${homestay.homestayName} view ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Main Content + Booking Sidebar */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-10">
          {/* Host Family Introduction */}
          <section className="rounded-xl border border-[#E2DDD3] bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DDD3] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
                  Your Host Family
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#1E2420]">
                  Hosted by {homestay.hostFamilyName}
                </h2>
                <p className="text-xs text-[#6B736E] mt-1">
                  {homestay.totalRooms} guest rooms · Up to {homestay.maxGuests} guests · {homestay.roomType}
                </p>
              </div>
              <button
                type="button"
                onClick={handleMessageHost}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1B4332]/30 text-xs font-semibold text-[#1B4332] hover:bg-[#F9F8F5] whitespace-nowrap self-start"
              >
                <MessageSquare className="h-4 w-4" />
                Message Host
              </button>
            </div>
            <p className="mt-4 text-sm text-[#2C332F] leading-relaxed">{homestay.description}</p>
          </section>

          {/* Rooms & Facilities */}
          <section className="space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#1E2420] border-b border-[#E2DDD3] pb-2">
              Rooms, Heating &amp; Facilities
            </h2>

            {rooms.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rooms.map((rm) => (
                  <div key={rm.id} className="rounded-xl border border-[#E2DDD3] bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm text-[#1E2420]">{rm.roomName}</h3>
                      <span className="text-xs font-semibold text-[#1B4332] tabular-nums">
                        ₹{rm.pricePerNight.toLocaleString('en-IN')}/night
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B736E]">
                      {rm.roomType} · Max {rm.maxGuests} guests
                    </p>
                    {rm.bedConfiguration && (
                      <p className="mt-2 text-xs text-[#4A524D]">{rm.bedConfiguration}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-4 flex items-start gap-3">
                <Flame className="h-5 w-5 text-[#5C4033] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs text-[#1E2420]">Heating Arrangements</p>
                  <p className="text-xs text-[#4A524D] mt-1">{homestay.heatingInfo || 'Warm woollen blankets and seasonal heating'}</p>
                </div>
              </div>
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-4 flex items-start gap-3">
                <Bath className="h-5 w-5 text-[#5C4033] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs text-[#1E2420]">Bathroom Facilities</p>
                  <p className="text-xs text-[#4A524D] mt-1">{homestay.bathroomInfo || 'Clean private bathroom with hot water'}</p>
                </div>
              </div>
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-4 flex items-start gap-3">
                <Wifi className="h-5 w-5 text-[#5C4033] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs text-[#1E2420]">Internet &amp; Signal</p>
                  <p className="text-xs text-[#4A524D] mt-1">{homestay.internetInfo || 'Local mobile connectivity available'}</p>
                </div>
              </div>
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-4 flex items-start gap-3">
                <Car className="h-5 w-5 text-[#5C4033] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs text-[#1E2420]">Parking &amp; Access</p>
                  <p className="text-xs text-[#4A524D] mt-1">
                    {homestay.parkingInfo || 'Village trail parking nearby'}
                    {homestay.accessibilityInfo ? ` · ${homestay.accessibilityInfo}` : ''}
                  </p>
                </div>
              </div>
            </div>

            {homestay.facilities && homestay.facilities.length > 0 && (
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B736E] mb-3">
                  Included Amenities
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#2C332F]">
                  {homestay.facilities.map((fac) => (
                    <div key={fac} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4332] shrink-0" />
                      <span>{fac}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Food & Dining */}
          <section className="rounded-xl border border-[#E2DDD3] bg-white p-6 space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#1E2420] flex items-center gap-2">
              <Utensils className="h-5 w-5 text-[#1B4332]" />
              Traditional Food &amp; Dining
            </h2>
            <p className="text-sm text-[#4A524D]">
              {homestay.mealPlanType === 'included'
                ? 'Home-cooked breakfast and dinner are included in the nightly stay tariff.'
                : homestay.mealPlanType === 'additional_cost'
                  ? 'Fresh homemade meals are prepared by the family at an additional per-meal contribution arranged directly with your host.'
                  : 'Kitchen access is available for simple self-catering.'}
            </p>
            {homestay.confirmedDishes && homestay.confirmedDishes.length > 0 && (
              <p className="text-xs text-[#2C332F]">
                <strong>Confirmed Dishes Offered:</strong> {homestay.confirmedDishes.join(' · ')}
              </p>
            )}
          </section>

          {/* Nearby Attractions & House Rules */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#E2DDD3] bg-white p-5">
              <h3 className="font-display text-lg font-semibold text-[#1E2420] flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#5C4033]" />
                Nearby Attractions
              </h3>
              <ul className="mt-3 space-y-1.5 text-xs text-[#4A524D]">
                {(homestay.nearbyAttractions || ['Village walking trails', 'Local temple & ridge viewpoint']).map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E2DDD3] bg-white p-5">
              <h3 className="font-display text-lg font-semibold text-[#1E2420] flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#5C4033]" />
                Timings &amp; House Rules
              </h3>
              <p className="mt-2 text-xs text-[#2C332F]">
                Check-in: <strong>{homestay.checkInTime || '12:00 PM'}</strong> · Check-out: <strong>{homestay.checkOutTime || '10:30 AM'}</strong>
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-[#4A524D]">
                {(homestay.houseRules || ['Respect quiet village evenings', 'Zero single-use plastics']).map((rule) => (
                  <li key={rule}>• {rule}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Guest Reviews */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1E2420] border-b border-[#E2DDD3] pb-2">
              Guest Reviews
            </h2>
            {reviews.length === 0 ? (
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-6 text-sm text-[#4A524D]">
                No verified stay reviews submitted yet. Only travellers with a completed booking at this homestay can leave a review.
              </div>
            ) : (
              <>
                {reviewStats && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-[#E2DDD3] bg-white p-4 text-xs">
                    <div>Hospitality: <strong className="tabular-nums">{reviewStats.hospitality}/5</strong></div>
                    <div>Cleanliness: <strong className="tabular-nums">{reviewStats.cleanliness}/5</strong></div>
                    <div>Food Quality: <strong className="tabular-nums">{reviewStats.foodQuality}/5</strong></div>
                    <div>Location: <strong className="tabular-nums">{reviewStats.location}/5</strong></div>
                    <div>Cultural Experience: <strong className="tabular-nums">{reviewStats.culturalExperience}/5</strong></div>
                    <div>Value for Money: <strong className="tabular-nums">{reviewStats.valueForMoney}/5</strong></div>
                  </div>
                )}
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-[#1E2420]">{rev.travellerName}</p>
                        <RatingSummary rating={rev.overallRating} />
                      </div>
                      <p className="mt-2 text-sm text-[#4A524D] leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        {/* Sticky Booking Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-sm">
          <div className="flex items-baseline justify-between border-b border-[#E2DDD3] pb-4">
            <div className="tabular-nums">
              <span className="font-display text-2xl font-semibold text-[#1E2420]">
                ₹{nightlyRate.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-[#6B736E]"> / night</span>
            </div>
            <span className="text-xs text-[#4A524D]">
              Available {homestay.availableFrom || 'Year-round'} to {homestay.availableTo || 'Open'}
            </span>
          </div>

          {!isLiveInFirestore && (
            <div className="mt-4 rounded-lg border border-[#5C4033]/30 bg-[#EFECE6]/70 p-3.5 text-xs text-[#2C241E]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-[#5C4033] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Demonstration Catalog Preview</p>
                  <p className="mt-0.5 text-[#4A524D]">
                    {isAdmin
                      ? 'Initialize the sample catalog in Firestore to test live booking requests on this listing.'
                      : 'Sign in as Admin or book a live host-created homestay to test Firestore reservations.'}
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={bookingBusy}
                      onClick={handleSeedDemoNow}
                      className="mt-2 px-3 py-1.5 rounded bg-[#1B4332] text-white text-xs font-medium hover:bg-[#143326]"
                    >
                      Initialize Live Sample Catalog
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleBook} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Check-in</label>
                <input
                  type="date"
                  required
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs tabular-nums focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Check-out</label>
                <input
                  type="date"
                  required
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs tabular-nums focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Guests</label>
                <div className="relative">
                  <Users className="h-3.5 w-3.5 text-[#6B736E] absolute left-3 top-2.5" />
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2DDD3] pl-8 pr-3 py-2 text-xs bg-white tabular-nums focus:border-[#1B4332] focus:outline-none"
                  >
                    {Array.from({ length: homestay.maxGuests }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Room Selection</label>
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white focus:border-[#1B4332] focus:outline-none"
                >
                  {rooms.length === 0 ? (
                    <option value="">{homestay.roomType}</option>
                  ) : (
                    rooms.map((rm) => (
                      <option key={rm.id} value={rm.id}>
                        {rm.roomName} (₹{rm.pricePerNight})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {relatedExperiences.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[#2C332F] mb-2">
                  Add Voluntary Cultural Experiences (Optional)
                </label>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {relatedExperiences.map((exp) => (
                    <label
                      key={exp.id}
                      className="flex items-start gap-2.5 rounded-lg border border-[#E2DDD3] p-2.5 text-xs cursor-pointer hover:bg-[#F9F8F5]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedExpIds.includes(exp.id)}
                        onChange={() => handleToggleExp(exp.id)}
                        className="mt-0.5 accent-[#1B4332]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#1E2420]">{exp.title}</p>
                        <p className="text-[#6B736E] tabular-nums">
                          {exp.duration} · ₹{exp.pricePerPerson} / person
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">
                Special Requests or Dietary Notes
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Arrival time, vegetarian/vegan preferences, mobility questions..."
                className="w-full rounded-lg border border-[#E2DDD3] p-2.5 text-xs focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            {/* Pricing Breakdown */}
            <div className="rounded-lg bg-[#F9F8F5] border border-[#E2DDD3] p-4 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-[#4A524D]">
                <span>
                  ₹{nightlyRate.toLocaleString('en-IN')} × {nights} {nights === 1 ? 'night' : 'nights'}
                </span>
                <span>₹{baseStayTotal.toLocaleString('en-IN')}</span>
              </div>
              {experiencesTotal > 0 && (
                <div className="flex justify-between text-[#4A524D]">
                  <span>Optional experiences ({guests} guests)</span>
                  <span>₹{experiencesTotal.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="pt-2 border-t border-[#E2DDD3] flex justify-between font-semibold text-sm text-[#1E2420]">
                <span>Estimated Total</span>
                <span>₹{totalPrice.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-[#6B736E] leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-[#1B4332] shrink-0 mt-0.5" />
              <span>
                Request-based booking: No online payment is charged now. Your host reviews dates and confirms directly; settlement terms are shared upon acceptance.
              </span>
            </div>

            <button
              type="submit"
              disabled={bookingBusy || nights < 1}
              className="w-full py-3 px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {bookingBusy ? 'Submitting Request...' : 'Book This Homestay'}
            </button>
          </form>
        </aside>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-xl font-semibold text-[#1E2420]">
              Report Safety or Listing Concern
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white"
                >
                  <option>Inaccurate listing details</option>
                  <option>Safety or accessibility concern</option>
                  <option>Suspicious or fraudulent activity</option>
                  <option>Environmental or cultural concern</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Details *</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the concern clearly so our moderation team can investigate..."
                  className="w-full rounded-lg border border-[#E2DDD3] p-3 text-xs focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="px-4 py-2 text-xs font-medium border border-[#E2DDD3] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportBusy}
                className="px-4 py-2 text-xs font-medium text-white bg-[#B85A3A] rounded-lg hover:bg-[#9E492D]"
              >
                {reportBusy ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
