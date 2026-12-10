import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  CalendarCheck,
  Compass,
  Home,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteExperience,
  deleteHomestay,
  deleteRoom,
  fetchHostBookings,
  fetchHostExperiences,
  fetchHostHomestays,
  fetchHostRooms,
  markConversationRead,
  saveExperience,
  saveHomestay,
  saveRoom,
  sendMessage,
  subscribeConversationMessages,
  subscribeUserConversations,
  updateBookingStatus,
  uploadListingPhoto,
} from '../services/firestoreService';
import {
  Booking,
  Conversation,
  EXPERIENCE_CATEGORIES,
  Experience,
  ExperienceCategory,
  HOMESTAY_CATEGORIES,
  HimalayanState,
  Homestay,
  HomestayCategory,
  MealPlanType,
  Message,
  Room,
} from '../types';
import { IMG_KUMAON } from '../data/sampleCatalog';
import { ConfirmDialog, StatusText } from '../components/ui/Primitives';

export function HostDashboardPage() {
  const { user, userProfile, hostProfile, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'bookings' | 'homestays' | 'rooms' | 'experiences' | 'messages'>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [homestays, setHomestays] = useState<Homestay[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgText, setMsgText] = useState('');
  const [loading, setLoading] = useState(true);

  // Alternative date note modal
  const [altTarget, setAltTarget] = useState<Booking | null>(null);
  const [altNote, setAltNote] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'homestay' | 'room' | 'exp'; id: string; name: string } | null>(null);

  // Homestay Editor Modal
  const [editingHomestay, setEditingHomestay] = useState<Partial<Homestay> | null>(null);
  const [savingHomestay, setSavingHomestay] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Room Form
  const [newRoom, setNewRoom] = useState({
    homestayId: '',
    roomName: '',
    roomType: 'Private Double Room',
    maxGuests: 2,
    pricePerNight: 2000,
    bedConfiguration: '1 Queen Bed with Woollen Quilts',
    heatingType: 'Room Heater / Bukhari',
    bathroomType: 'Private Attached Bath',
  });

  // Experience Form
  const [editingExp, setEditingExp] = useState<Partial<Experience> | null>(null);
  const [savingExp, setSavingExp] = useState(false);

  const loadHostWorkspace = async () => {
    if (!user || !isEmailVerified) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bks, hs, rms, exps] = await Promise.all([
        fetchHostBookings(user.uid),
        fetchHostHomestays(user.uid),
        fetchHostRooms(user.uid),
        fetchHostExperiences(user.uid),
      ]);
      setBookings(bks);
      setHomestays(hs);
      setRooms(rms);
      setExperiences(exps);
      if (hs.length > 0 && !newRoom.homestayId) {
        setNewRoom((prev) => ({ ...prev, homestayId: hs[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostWorkspace();
  }, [user, isEmailVerified]);

  useEffect(() => {
    if (!user || !isEmailVerified) return;
    return subscribeUserConversations(user.uid, 'hostId', (items) => {
      setConversations(items);
      if (!activeConvId && items.length > 0) setActiveConvId(items[0].id);
    });
  }, [user, isEmailVerified]);

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;
  useEffect(() => {
    if (!activeConv || !user || !isEmailVerified) {
      setMessages([]);
      return;
    }
    markConversationRead(activeConv, user.uid).catch(() => {});
    return subscribeConversationMessages(activeConv.id, setMessages);
  }, [activeConv?.id, user, isEmailVerified]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1E2420]">Host Dashboard</h1>
        <p className="mt-2 text-sm text-[#4A524D]">Sign in to list your traditional Himalayan home and manage guest bookings.</p>
        <Link to="/auth" className="mt-6 inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg">
          Sign In as Host
        </Link>
      </div>
    );
  }

  const confirmedRevenue = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const openNewHomestay = () => {
    setEditingHomestay({
      homestayName: '',
      hostFamilyName: hostProfile?.familyName || userProfile?.displayName || '',
      village: hostProfile?.village || '',
      district: hostProfile?.district || '',
      state: hostProfile?.state || 'Uttarakhand',
      category: 'Traditional Himalayan Homes',
      description: '',
      images: [IMG_KUMAON],
      totalRooms: 2,
      maxGuests: 4,
      roomType: 'Private Himalayan Double Room',
      pricePerNight: 2200,
      facilities: ['Home-cooked meals', 'Hot water', 'Mountain view'],
      traditionalFoodAvailable: true,
      mealPlanType: 'included',
      confirmedDishes: [],
      heatingInfo: 'Warm woollen quilts and room heater',
      bathroomInfo: 'Attached private bathroom with hot water',
      internetInfo: 'Mobile 4G connectivity',
      parkingInfo: 'Village path parking nearby',
      nearbyAttractions: [],
      accessibilityInfo: '',
      houseRules: ['Respect quiet village hours after 9:30 PM'],
      checkInTime: '12:00 PM',
      checkOutTime: '10:30 AM',
      availableFrom: '2026-01-01',
      availableTo: '2027-12-31',
      status: 'published',
      isDemo: false,
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingHomestay) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadListingPhoto('homestays', file);
      setEditingHomestay((prev) =>
        prev ? { ...prev, images: [...(prev.images || []), url] } : prev,
      );
      showToast('Photo uploaded', 'Added to homestay gallery.', 'success');
    } catch (err) {
      showToast(
        'Storage upload unavailable',
        'You can also paste a verified image URL directly below.',
        'info',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveHomestay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHomestay || !user) return;
    setSavingHomestay(true);
    try {
      await saveHomestay(
        {
          hostId: user.uid,
          homestayName: editingHomestay.homestayName || '',
          hostFamilyName: editingHomestay.hostFamilyName || '',
          village: editingHomestay.village || '',
          district: editingHomestay.district || '',
          state: (editingHomestay.state as HimalayanState) || 'Uttarakhand',
          category: (editingHomestay.category as HomestayCategory) || 'Traditional Himalayan Homes',
          description: editingHomestay.description || '',
          images: editingHomestay.images?.length ? editingHomestay.images : [IMG_KUMAON],
          totalRooms: Number(editingHomestay.totalRooms) || 1,
          maxGuests: Number(editingHomestay.maxGuests) || 2,
          roomType: editingHomestay.roomType || 'Private Double Room',
          pricePerNight: Number(editingHomestay.pricePerNight) || 1500,
          facilities: editingHomestay.facilities || [],
          traditionalFoodAvailable: Boolean(editingHomestay.traditionalFoodAvailable),
          mealPlanType: (editingHomestay.mealPlanType as MealPlanType) || 'included',
          confirmedDishes: editingHomestay.confirmedDishes || [],
          heatingInfo: editingHomestay.heatingInfo,
          bathroomInfo: editingHomestay.bathroomInfo,
          internetInfo: editingHomestay.internetInfo,
          parkingInfo: editingHomestay.parkingInfo,
          nearbyAttractions: editingHomestay.nearbyAttractions || [],
          accessibilityInfo: editingHomestay.accessibilityInfo,
          houseRules: editingHomestay.houseRules || [],
          checkInTime: editingHomestay.checkInTime,
          checkOutTime: editingHomestay.checkOutTime,
          availableFrom: editingHomestay.availableFrom,
          availableTo: editingHomestay.availableTo,
          status: editingHomestay.status || 'published',
          isDemo: false,
        },
        editingHomestay.id,
      );
      showToast('Homestay saved', editingHomestay.homestayName, 'success');
      setEditingHomestay(null);
      await loadHostWorkspace();
    } catch (err) {
      showToast('Could not save homestay', err instanceof Error ? err.message : 'Check required fields.', 'error');
    } finally {
      setSavingHomestay(false);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newRoom.homestayId) {
      showToast('Create a homestay first', 'Select which homestay this room belongs to.', 'info');
      return;
    }
    try {
      await saveRoom({
        ...newRoom,
        hostId: user.uid,
        isAvailable: true,
      });
      showToast('Room added', newRoom.roomName, 'success');
      setNewRoom((prev) => ({ ...prev, roomName: '' }));
      await loadHostWorkspace();
    } catch (err) {
      showToast('Could not add room', err instanceof Error ? err.message : 'Please try again.', 'error');
    }
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExp || !user) return;
    setSavingExp(true);
    try {
      await saveExperience(
        {
          hostId: user.uid,
          homestayId: editingExp.homestayId || '',
          title: editingExp.title || '',
          category: (editingExp.category as ExperienceCategory) || 'Traditional Himalayan Cooking',
          village: editingExp.village || hostProfile?.village || '',
          state: (editingExp.state as HimalayanState) || 'Uttarakhand',
          hostFamilyName: editingExp.hostFamilyName || hostProfile?.familyName || userProfile?.displayName || 'Host Family',
          description: editingExp.description || '',
          imageUrl: editingExp.imageUrl || IMG_KUMAON,
          duration: editingExp.duration || '2 hours',
          pricePerPerson: Number(editingExp.pricePerPerson) || 500,
          maxParticipants: Number(editingExp.maxParticipants) || 6,
          availabilityNote: editingExp.availabilityNote || '',
          safetyInfo: editingExp.safetyInfo || '',
          voluntaryConsentConfirmed: true,
          isActive: editingExp.isActive ?? true,
          isDemo: false,
        },
        editingExp.id,
      );
      showToast('Experience saved', editingExp.title, 'success');
      setEditingExp(null);
      await loadHostWorkspace();
    } catch (err) {
      showToast('Could not save experience', err instanceof Error ? err.message : 'Please check fields.', 'error');
    } finally {
      setSavingExp(false);
    }
  };

  const handleBookingAction = async (booking: Booking, status: Booking['status'], note?: string) => {
    try {
      await updateBookingStatus(booking, status, note);
      showToast(`Booking ${status}`, `${booking.travellerName} · ${booking.homestayName}`, 'success');
      setAltTarget(null);
      setAltNote('');
      await loadHostWorkspace();
    } catch (err) {
      showToast('Action failed', err instanceof Error ? err.message : 'Could not update booking.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'homestay') await deleteHomestay(deleteTarget.id);
      if (deleteTarget.type === 'room') await deleteRoom(deleteTarget.id);
      if (deleteTarget.type === 'exp') await deleteExperience(deleteTarget.id);
      showToast('Deleted', deleteTarget.name, 'info');
      setDeleteTarget(null);
      await loadHostWorkspace();
    } catch (err) {
      showToast('Delete failed', err instanceof Error ? err.message : 'Try again.', 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !msgText.trim()) return;
    const text = msgText;
    setMsgText('');
    await sendMessage(
      activeConv,
      hostProfile?.familyName || userProfile?.displayName || 'Host',
      text,
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
            Host Home Management
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#1E2420]">
            {hostProfile?.familyName || userProfile?.displayName || 'Your Homestay Studio'}
          </h1>
          <div className="mt-1 flex items-center gap-3 text-xs text-[#4A524D]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" />
              Verification:{' '}
              <StatusText status={hostProfile ? hostProfile.verificationStatus : 'pending'} />
            </span>
            <Link to="/become-a-host" className="text-[#1B4332] font-medium hover:underline">
              {hostProfile ? 'Edit Host Profile' : 'Complete Host Verification'}
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openNewHomestay}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
          >
            <Plus className="h-4 w-4" />
            Add New Homestay
          </button>
          <button
            type="button"
            onClick={() =>
              setEditingExp({
                title: '',
                category: 'Traditional Himalayan Cooking',
                village: hostProfile?.village || '',
                state: hostProfile?.state || 'Uttarakhand',
                hostFamilyName: hostProfile?.familyName || userProfile?.displayName || '',
                description: '',
                duration: '2 hours',
                pricePerPerson: 500,
                maxParticipants: 6,
                voluntaryConsentConfirmed: true,
                isActive: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1E2420] border border-[#E2DDD3] bg-white rounded-lg hover:bg-[#F9F8F5]"
          >
            <Plus className="h-4 w-4" />
            Add Experience
          </button>
        </div>
      </div>

      {/* Host Analytics Strip */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Active Homestays</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#1E2420] tabular-nums">{homestays.length}</p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Pending Requests</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#5C4033] tabular-nums">
            {bookings.filter((b) => b.status === 'pending').length}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Confirmed &amp; Completed</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#1B4332] tabular-nums">
            {bookings.filter((b) => b.status === 'confirmed' || b.status === 'completed').length}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-4">
          <p className="text-xs text-[#6B736E]">Estimated Stay Revenue</p>
          <p className="mt-1 font-display text-2xl font-semibold text-[#1E2420] tabular-nums">
            ₹{confirmedRevenue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-1 p-1 rounded-lg bg-[#EFECE6] w-fit">
        {[
          { id: 'bookings', label: `Bookings (${bookings.length})`, icon: CalendarCheck },
          { id: 'homestays', label: `Homestays (${homestays.length})`, icon: Home },
          { id: 'rooms', label: `Rooms (${rooms.length})`, icon: BedDouble },
          { id: 'experiences', label: `Experiences (${experiences.length})`, icon: Compass },
          { id: 'messages', label: `Guest Messages`, icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id ? 'bg-white text-[#1E2420] shadow-sm' : 'text-[#4A524D] hover:text-[#1E2420]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-[#6B736E]">Loading host workspace...</p>
        ) : activeTab === 'bookings' ? (
          <div className="space-y-4">
            {bookings.length === 0 ? (
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-10 text-center text-sm text-[#4A524D]">
                No booking requests yet. Publish a homestay to start receiving guest stay requests.
              </div>
            ) : (
              bookings.map((bk) => (
                <div key={bk.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <StatusText status={bk.status} />
                      <span className="text-xs text-[#6B736E] tabular-nums">
                        {bk.checkIn} → {bk.checkOut} · {bk.nights} nights · {bk.guests} guests
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#1E2420]">
                      Guest: {bk.travellerName} — {bk.homestayName}
                    </h3>
                    {bk.specialRequests && (
                      <p className="mt-1.5 text-xs text-[#4A524D]">Guest note: &ldquo;{bk.specialRequests}&rdquo;</p>
                    )}
                    {bk.selectedExperienceTitles && bk.selectedExperienceTitles.length > 0 && (
                      <p className="mt-1 text-xs text-[#5C4033]">
                        Requested experiences: {bk.selectedExperienceTitles.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-[#1E2420] mr-2 tabular-nums">
                      ₹{bk.totalPrice.toLocaleString('en-IN')}
                    </span>
                    {bk.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleBookingAction(bk, 'confirmed')}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
                        >
                          Accept Stay
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAltTarget(bk);
                            setAltNote(bk.alternativeDatesNote || '');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-[#1E2420] border border-[#E2DDD3] rounded-lg hover:bg-[#F9F8F5]"
                        >
                          Suggest Dates
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBookingAction(bk, 'rejected')}
                          className="px-3 py-1.5 text-xs font-medium text-[#B85A3A] border border-[#B85A3A]/30 rounded-lg hover:bg-[#B85A3A]/5"
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {bk.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleBookingAction(bk, 'completed')}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#5C4033] rounded-lg hover:bg-[#4A3228]"
                      >
                        Mark Stay Completed
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'homestays' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {homestays.map((hs) => (
              <div key={hs.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <StatusText status={hs.status} />
                    <span className="text-xs font-semibold tabular-nums">₹{hs.pricePerNight}/night</span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#1E2420]">{hs.homestayName}</h3>
                  <p className="text-xs text-[#4A524D]">{hs.village}, {hs.state} · {hs.totalRooms} rooms</p>
                  <p className="mt-2 text-sm text-[#4A524D] line-clamp-2">{hs.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingHomestay(hs)}
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      Edit Details
                    </button>
                    <Link to={`/homestays/${hs.id}`} className="text-xs text-[#4A524D] hover:underline">
                      Preview
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'homestay', id: hs.id, name: hs.homestayName })}
                    className="inline-flex items-center gap-1 text-xs text-[#B85A3A] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'rooms' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleAddRoom} className="lg:col-span-5 rounded-xl border border-[#E2DDD3] bg-white p-5 space-y-3 h-fit">
              <h3 className="font-display text-lg font-semibold text-[#1E2420]">Add a Guest Room</h3>
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Homestay</label>
                <select
                  value={newRoom.homestayId}
                  onChange={(e) => setNewRoom((p) => ({ ...p, homestayId: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs bg-white"
                >
                  {homestays.map((h) => (
                    <option key={h.id} value={h.id}>{h.homestayName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Room Name *</label>
                <input
                  type="text"
                  required
                  value={newRoom.roomName}
                  onChange={(e) => setNewRoom((p) => ({ ...p, roomName: e.target.value }))}
                  placeholder="e.g. Sunlit Deodar Balcony Room"
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2C332F] mb-1">Max Guests</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={newRoom.maxGuests}
                    onChange={(e) => setNewRoom((p) => ({ ...p, maxGuests: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2C332F] mb-1">Price / Night (₹)</label>
                  <input
                    type="number"
                    min={200}
                    value={newRoom.pricePerNight}
                    onChange={(e) => setNewRoom((p) => ({ ...p, pricePerNight: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#143326]"
              >
                Save Room
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {rooms.map((rm) => (
                <div key={rm.id} className="rounded-xl border border-[#E2DDD3] bg-white p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-[#1E2420]">{rm.roomName}</p>
                    <p className="text-xs text-[#6B736E] tabular-nums">
                      {rm.roomType} · Max {rm.maxGuests} guests · ₹{rm.pricePerNight}/night
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await saveRoom({ ...rm, isAvailable: !rm.isAvailable }, rm.id);
                        await loadHostWorkspace();
                      }}
                      className="text-xs font-medium text-[#1B4332] hover:underline"
                    >
                      {rm.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'room', id: rm.id, name: rm.roomName })}
                      className="text-xs text-[#B85A3A] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'experiences' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {experiences.map((exp) => (
              <div key={exp.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#6B736E]">{exp.category} · {exp.duration}</p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-[#1E2420]">{exp.title}</h3>
                  <p className="mt-2 text-sm text-[#4A524D] line-clamp-2">{exp.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between text-xs">
                  <span className="font-semibold tabular-nums">₹{exp.pricePerPerson} / person</span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingExp(exp)}
                      className="font-semibold text-[#1B4332] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'exp', id: exp.id, name: exp.title })}
                      className="text-[#B85A3A] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-xl border border-[#E2DDD3] bg-white overflow-hidden min-h-[420px]">
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2DDD3] divide-y divide-[#E2DDD3]">
              {conversations.length === 0 ? (
                <p className="p-6 text-xs text-[#6B736E]">No guest messages yet.</p>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full text-left p-4 ${activeConvId === conv.id ? 'bg-[#EFECE6]/70' : ''}`}
                  >
                    <div className="flex justify-between">
                      <p className="text-sm font-semibold text-[#1E2420]">{conv.travellerName}</p>
                      {conv.unreadByHost && <span className="text-[11px] font-semibold text-[#B85A3A]">Unread</span>}
                    </div>
                    <p className="text-xs text-[#6B736E] truncate">{conv.homestayName}</p>
                  </button>
                ))
              )}
            </div>
            <div className="lg:col-span-8 flex flex-col justify-between p-5">
              {!activeConv ? (
                <p className="text-sm text-[#6B736E] m-auto">Select a guest thread.</p>
              ) : (
                <>
                  <div className="space-y-3 overflow-y-auto max-h-72 pr-2">
                    {messages.map((m) => (
                      <div key={m.id} className={`flex ${m.senderId === user.uid ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-md rounded-xl px-4 py-2 text-sm ${m.senderId === user.uid ? 'bg-[#1B4332] text-white' : 'bg-[#EFECE6] text-[#1E2420]'}`}>
                          <p className="text-[11px] opacity-75">{m.senderName}</p>
                          <p>{m.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendMessage} className="mt-4 pt-3 border-t border-[#E2DDD3] flex gap-2">
                    <input
                      type="text"
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      placeholder="Reply to guest..."
                      className="flex-1 rounded-lg border border-[#E2DDD3] px-3 py-2 text-sm"
                    />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-xs font-semibold inline-flex items-center gap-1">
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Homestay Create/Edit Modal */}
      {editingHomestay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveHomestay}
            className="w-full max-w-2xl rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl space-y-4 my-8 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="font-display text-2xl font-semibold text-[#1E2420]">
              {editingHomestay.id ? 'Edit Homestay Listing' : 'Add Your Himalayan Homestay'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Homestay Name *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editingHomestay.homestayName || ''}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, homestayName: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Host Family Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editingHomestay.hostFamilyName || ''}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, hostFamilyName: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Village *</label>
                <input
                  type="text"
                  required
                  value={editingHomestay.village || ''}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, village: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">District *</label>
                <input
                  type="text"
                  required
                  value={editingHomestay.district || ''}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, district: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">State *</label>
                <select
                  value={editingHomestay.state || 'Uttarakhand'}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, state: e.target.value as HimalayanState }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 bg-white"
                >
                  <option value="Uttarakhand">Uttarakhand</option>
                  <option value="Himachal Pradesh">Himachal Pradesh</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Category *</label>
                <select
                  value={editingHomestay.category || 'Traditional Himalayan Homes'}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, category: e.target.value as HomestayCategory }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 bg-white"
                >
                  {HOMESTAY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Price per Night (₹) *</label>
                <input
                  type="number"
                  required
                  min={200}
                  value={editingHomestay.pricePerNight || 2000}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, pricePerNight: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Max Guests *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={40}
                  value={editingHomestay.maxGuests || 4}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, maxGuests: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Meal Plan</label>
                <select
                  value={editingHomestay.mealPlanType || 'included'}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, mealPlanType: e.target.value as MealPlanType }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 bg-white"
                >
                  <option value="included">Meals Included in Price</option>
                  <option value="additional_cost">Available at Additional Cost</option>
                  <option value="self_catering">Self-Catering</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Status</label>
                <select
                  value={editingHomestay.status || 'published'}
                  onChange={(e) => setEditingHomestay((p) => ({ ...p!, status: e.target.value as Homestay['status'] }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 bg-white"
                >
                  <option value="published">Published (Visible to Travellers)</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium mb-1">Property Description * (min 20 characters)</label>
              <textarea
                required
                minLength={20}
                rows={3}
                value={editingHomestay.description || ''}
                onChange={(e) => setEditingHomestay((p) => ({ ...p!, description: e.target.value }))}
                className="w-full rounded-lg border border-[#E2DDD3] p-3"
              />
            </div>

            <div className="text-xs space-y-2">
              <label className="block font-medium">Property Photos</label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2DDD3] bg-[#F9F8F5] cursor-pointer hover:bg-[#EFECE6]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                <span className="text-[#6B736E]">{(editingHomestay.images || []).length} photo(s) attached</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditingHomestay(null)} className="px-4 py-2 text-xs font-medium border border-[#E2DDD3] rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={savingHomestay} className="px-5 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]">
                {savingHomestay ? 'Saving...' : 'Save Homestay'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Experience Create/Edit Modal */}
      {editingExp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveExperience} className="w-full max-w-lg rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1E2420]">
              {editingExp.id ? 'Edit Cultural Experience' : 'Offer a Cultural Experience'}
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Experience Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editingExp.title || ''}
                  onChange={(e) => setEditingExp((p) => ({ ...p!, title: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Category</label>
                  <select
                    value={editingExp.category || 'Traditional Himalayan Cooking'}
                    onChange={(e) => setEditingExp((p) => ({ ...p!, category: e.target.value as ExperienceCategory }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2 bg-white"
                  >
                    {EXPERIENCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Duration *</label>
                  <input
                    type="text"
                    required
                    value={editingExp.duration || '2 hours'}
                    onChange={(e) => setEditingExp((p) => ({ ...p!, duration: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Price / Person (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingExp.pricePerPerson ?? 500}
                    onChange={(e) => setEditingExp((p) => ({ ...p!, pricePerPerson: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Max Participants *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={30}
                    value={editingExp.maxParticipants || 6}
                    onChange={(e) => setEditingExp((p) => ({ ...p!, maxParticipants: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Description * (min 15 characters)</label>
                <textarea
                  required
                  minLength={15}
                  rows={3}
                  value={editingExp.description || ''}
                  onChange={(e) => setEditingExp((p) => ({ ...p!, description: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2DDD3] p-3"
                />
              </div>
              <label className="flex items-start gap-2 text-[#4A524D]">
                <input type="checkbox" required defaultChecked className="mt-0.5 accent-[#1B4332]" />
                <span>I confirm this cultural activity is voluntary and offered with full family consent.</span>
              </label>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setEditingExp(null)} className="px-4 py-2 text-xs font-medium border border-[#E2DDD3] rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={savingExp} className="px-5 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]">
                {savingExp ? 'Saving...' : 'Save Experience'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Suggest Alternative Dates Modal */}
      {altTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#1E2420]">
              Suggest Alternative Dates to {altTarget.travellerName}
            </h3>
            <textarea
              rows={3}
              value={altNote}
              onChange={(e) => setAltNote(e.target.value)}
              placeholder="e.g. Those dates are booked for harvest, however we have rooms open 3 days later..."
              className="w-full rounded-lg border border-[#E2DDD3] p-3 text-xs"
            />
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setAltTarget(null)} className="px-4 py-2 text-xs font-medium border border-[#E2DDD3] rounded-lg">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleBookingAction(altTarget, 'rejected', altNote)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#5C4033] rounded-lg"
              >
                Send Suggestion &amp; Close Request
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        description="This action permanently removes the item from Firestore."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
