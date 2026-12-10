import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bell, Calendar, Heart, MessageSquare, Send, Star, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchTravellerBookings,
  fetchUserFavorites,
  fetchUserReviews,
  markConversationRead,
  markNotificationRead,
  sendMessage,
  subscribeConversationMessages,
  subscribeNotifications,
  subscribeUserConversations,
  submitReviewForBooking,
  updateBookingStatus,
} from '../services/firestoreService';
import { Booking, Conversation, Favorite, Message, NotificationItem, Review } from '../types';
import { ConfirmDialog, StatusText } from '../components/ui/Primitives';

export function TravellerDashboardPage() {
  const { user, userProfile, privateProfile, isEmailVerified, updateProfiles } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') || 'bookings') as
    | 'bookings'
    | 'messages'
    | 'wishlist'
    | 'reviews'
    | 'notifications'
    | 'settings';

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgText, setMsgText] = useState('');
  const [loading, setLoading] = useState(true);

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  // Review Modal state
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [scores, setScores] = useState({
    hospitality: 5,
    cleanliness: 5,
    foodQuality: 5,
    location: 5,
    culturalExperience: 5,
    valueForMoney: 5,
  });
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Profile Settings form
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [preferredRegion, setPreferredRegion] = useState('');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setBio(userProfile.bio || '');
      setPreferredRegion(userProfile.preferredRegion || '');
    }
    if (privateProfile) {
      setPhone(privateProfile.phone || '');
      setEmergencyContact(privateProfile.emergencyContact || '');
    }
  }, [userProfile, privateProfile]);

  const loadStaticData = async () => {
    if (!user || !isEmailVerified) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bks, favs, revs] = await Promise.all([
        fetchTravellerBookings(user.uid),
        fetchUserFavorites(user.uid),
        fetchUserReviews(user.uid),
      ]);
      setBookings(bks);
      setFavorites(favs);
      setReviews(revs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaticData();
  }, [user, isEmailVerified]);

  // Real-time conversations & notifications
  useEffect(() => {
    if (!user || !isEmailVerified) return;
    const unsubConv = subscribeUserConversations(user.uid, 'travellerId', (items) => {
      setConversations(items);
      if (!activeConvId && items.length > 0) setActiveConvId(items[0].id);
    });
    const unsubNotif = subscribeNotifications(user.uid, setNotifications);
    return () => {
      unsubConv();
      unsubNotif();
    };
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
        <h1 className="font-display text-3xl font-semibold text-[#1E2420]">Traveller Dashboard</h1>
        <p className="mt-2 text-sm text-[#4A524D]">Sign in to view your bookings, messages, and saved stays.</p>
        <Link to="/auth" className="mt-6 inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg">
          Sign In
        </Link>
      </div>
    );
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !msgText.trim()) return;
    const text = msgText;
    setMsgText('');
    try {
      await sendMessage(activeConv, userProfile?.displayName || user.displayName || 'Traveller', text);
    } catch (err) {
      showToast('Failed to send message', err instanceof Error ? err.message : 'Please try again.', 'error');
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    try {
      await updateBookingStatus(cancelTarget, 'cancelled');
      showToast('Booking cancelled', cancelTarget.homestayName, 'info');
      setCancelTarget(null);
      await loadStaticData();
    } catch (err) {
      showToast('Could not cancel', err instanceof Error ? err.message : 'Please try again.', 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (reviewComment.trim().length < 10) {
      showToast('Review too short', 'Please write at least 10 characters about your stay.', 'error');
      return;
    }
    setReviewBusy(true);
    try {
      await submitReviewForBooking(reviewTarget, scores, reviewComment);
      showToast('Review published', 'Thank you for sharing your mountain stay experience.', 'success');
      setReviewTarget(null);
      setReviewComment('');
      await loadStaticData();
    } catch (err) {
      showToast('Could not submit review', err instanceof Error ? err.message : 'Please try again.', 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfiles(
        { displayName, bio, preferredRegion },
        { phone, emergencyContact },
      );
      showToast('Profile settings saved', undefined, 'success');
    } catch (err) {
      showToast('Update failed', err instanceof Error ? err.message : 'Please check inputs.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const unreadMsgs = conversations.filter((c) => c.unreadByTraveller).length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DDD3] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
            Traveller Workspace
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#1E2420]">
            Welcome, {userProfile?.displayName || user.displayName || 'Traveller'}
          </h1>
        </div>
        <Link
          to="/homestays"
          className="px-4 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] whitespace-nowrap self-start"
        >
          Explore More Homestays
        </Link>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-1 p-1 rounded-lg bg-[#EFECE6] w-fit">
        {[
          { id: 'bookings', label: `My Bookings (${bookings.length})`, icon: Calendar },
          { id: 'messages', label: `Messages${unreadMsgs > 0 ? ` (${unreadMsgs})` : ''}`, icon: MessageSquare },
          { id: 'wishlist', label: `Saved (${favorites.length})`, icon: Heart },
          { id: 'reviews', label: `Reviews (${reviews.length})`, icon: Star },
          { id: 'notifications', label: `Alerts${unreadNotifs > 0 ? ` (${unreadNotifs})` : ''}`, icon: Bell },
          { id: 'settings', label: 'Profile & Safety', icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#1E2420] shadow-sm'
                  : 'text-[#4A524D] hover:text-[#1E2420]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            {loading ? (
              <p className="text-sm text-[#6B736E]">Loading bookings...</p>
            ) : bookings.length === 0 ? (
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-10 text-center">
                <p className="font-display text-xl font-semibold text-[#1E2420]">No stay requests yet</p>
                <p className="mt-2 text-sm text-[#4A524D]">Browse Uttarakhand and Himachal villages to request your first family stay.</p>
                <Link to="/homestays" className="mt-4 inline-block px-4 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg">
                  Find a Homestay
                </Link>
              </div>
            ) : (
              bookings.map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <StatusText status={bk.status} />
                      <span className="text-xs text-[#6B736E] tabular-nums">
                        {bk.checkIn} → {bk.checkOut} ({bk.nights} nights · {bk.guests} guests)
                      </span>
                    </div>
                    <Link to={`/homestays/${bk.homestayId}`}>
                      <h3 className="mt-1 font-display text-xl font-semibold text-[#1E2420] hover:text-[#1B4332]">
                        {bk.homestayName}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#4A524D]">{bk.village} · {bk.roomName}</p>
                    {bk.selectedExperienceTitles && bk.selectedExperienceTitles.length > 0 && (
                      <p className="mt-1.5 text-xs text-[#5C4033]">
                        Experiences: {bk.selectedExperienceTitles.join(', ')}
                      </p>
                    )}
                    {bk.alternativeDatesNote && (
                      <p className="mt-2 text-xs text-[#2C241E] bg-[#EFECE6] px-3 py-2 rounded-lg">
                        Host suggestion: {bk.alternativeDatesNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
                    <p className="text-base font-semibold text-[#1E2420] tabular-nums">
                      ₹{bk.totalPrice.toLocaleString('en-IN')}
                    </p>
                    <div className="flex items-center gap-2">
                      {(bk.status === 'pending' || bk.status === 'confirmed') && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(bk)}
                          className="px-3 py-1.5 text-xs font-medium text-[#B85A3A] border border-[#B85A3A]/30 rounded-lg hover:bg-[#B85A3A]/5"
                        >
                          Cancel Request
                        </button>
                      )}
                      {bk.status === 'completed' && !bk.reviewed && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(bk)}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
                        >
                          Write Review
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-xl border border-[#E2DDD3] bg-white overflow-hidden min-h-[460px]">
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2DDD3] divide-y divide-[#E2DDD3]">
              {conversations.length === 0 ? (
                <p className="p-6 text-xs text-[#6B736E]">
                  No conversations yet. Click &ldquo;Message Host&rdquo; on any homestay or experience page to start chatting.
                </p>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full text-left p-4 hover:bg-[#F9F8F5] transition-colors ${
                      activeConvId === conv.id ? 'bg-[#EFECE6]/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#1E2420]">{conv.hostName}</p>
                      {conv.unreadByTraveller && (
                        <span className="text-[11px] font-semibold text-[#B85A3A]">Unread</span>
                      )}
                    </div>
                    {conv.homestayName && (
                      <p className="text-xs text-[#5C4033] truncate">{conv.homestayName}</p>
                    )}
                    {conv.lastMessage && (
                      <p className="mt-1 text-xs text-[#6B736E] truncate">{conv.lastMessage}</p>
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-8 flex flex-col justify-between p-5">
              {!activeConv ? (
                <div className="flex-1 flex items-center justify-center text-sm text-[#6B736E]">
                  Select a conversation thread to view messages.
                </div>
              ) : (
                <>
                  <div className="border-b border-[#E2DDD3] pb-3 mb-4">
                    <h3 className="font-display text-lg font-semibold text-[#1E2420]">{activeConv.hostName}</h3>
                    {activeConv.homestayName && (
                      <p className="text-xs text-[#6B736E]">{activeConv.homestayName}</p>
                    )}
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto max-h-80 pr-2">
                    {messages.map((m) => {
                      const mine = m.senderId === user.uid;
                      return (
                        <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-md rounded-xl px-4 py-2.5 text-sm ${
                              mine
                                ? 'bg-[#1B4332] text-white'
                                : 'bg-[#EFECE6] text-[#1E2420]'
                            }`}
                          >
                            <p className="text-[11px] opacity-75 mb-0.5">{m.senderName}</p>
                            <p className="leading-relaxed">{m.text}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSendMessage} className="mt-4 pt-3 border-t border-[#E2DDD3] flex gap-2">
                    <input
                      type="text"
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      placeholder="Write a message to your host..."
                      className="flex-1 rounded-lg border border-[#E2DDD3] px-3.5 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#143326]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'wishlist' && (
          <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#1E2420]">Saved Favourites</h2>
              <Link to="/wishlist" className="text-xs font-semibold text-[#1B4332] hover:underline">
                Open Full Wishlist
              </Link>
            </div>
            {favorites.length === 0 ? (
              <p className="text-sm text-[#6B736E]">You have not saved any homestays, destinations, or experiences yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {favorites.map((f) => (
                  <Link
                    key={f.id}
                    to={f.itemType === 'homestay' ? `/homestays/${f.itemId}` : f.itemType === 'destination' ? `/destinations/${f.itemId}` : '/experiences'}
                    className="rounded-lg border border-[#E2DDD3] p-4 hover:border-[#1B4332]/40"
                  >
                    <p className="text-[11px] uppercase text-[#6B736E]">{f.itemType}</p>
                    <p className="font-semibold text-sm text-[#1E2420] mt-0.5">{f.title}</p>
                    {f.subtitle && <p className="text-xs text-[#4A524D] mt-0.5">{f.subtitle}</p>}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-4">
            {reviews.length === 0 ? (
              <div className="rounded-xl border border-[#E2DDD3] bg-white p-8 text-center text-sm text-[#4A524D]">
                You can submit a detailed 6-category review once a host marks your stay as Completed.
              </div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#E2DDD3] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <Link to={`/homestays/${r.homestayId}`} className="font-semibold text-sm text-[#1B4332] hover:underline">
                      View Homestay
                    </Link>
                    <span className="text-xs font-semibold tabular-nums">{r.overallRating}/5 Stars</span>
                  </div>
                  <p className="mt-2 text-sm text-[#2C332F]">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="rounded-xl border border-[#E2DDD3] bg-white divide-y divide-[#E2DDD3]">
            {notifications.length === 0 ? (
              <p className="p-6 text-sm text-[#6B736E]">No alerts right now.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className={`text-sm font-semibold ${n.isRead ? 'text-[#4A524D]' : 'text-[#1E2420]'}`}>
                      {n.title}
                    </p>
                    <p className="text-xs text-[#4A524D] mt-0.5">{n.body}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="text-xs font-medium text-[#1B4332] hover:underline whitespace-nowrap"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <form onSubmit={handleSaveProfile} className="max-w-2xl rounded-xl border border-[#E2DDD3] bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1E2420]">Personal Profile &amp; Safety Info</h2>
            <p className="text-xs text-[#6B736E]">
              Your phone number and emergency contact are stored in a private profile record accessible only to you and verified administrators.
            </p>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Preferred Himalayan Region</label>
              <input
                type="text"
                value={preferredRegion}
                onChange={(e) => setPreferredRegion(e.target.value)}
                placeholder="e.g. Kumaon, Tirthan Valley, Spiti"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Phone Number (Private)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2C332F] mb-1">Emergency Contact (Private)</label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & phone number"
                  className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">About You</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell mountain hosts about your travel interests..."
                className="w-full rounded-lg border border-[#E2DDD3] p-3 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#143326]"
            >
              {savingProfile ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Booking Request?"
        description={`Are you sure you want to cancel your stay request for ${cancelTarget?.homestayName}?`}
        confirmLabel="Cancel Stay"
        variant="danger"
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Review Submission Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleReviewSubmit} className="w-full max-w-lg rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#1E2420]">
              Review {reviewTarget.homestayName}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['hospitality', 'Hospitality'],
                  ['cleanliness', 'Cleanliness'],
                  ['foodQuality', 'Food Quality'],
                  ['location', 'Location'],
                  ['culturalExperience', 'Cultural Experience'],
                  ['valueForMoney', 'Value for Money'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block font-medium text-[#2C332F] mb-1">{label}</label>
                  <select
                    value={scores[key]}
                    onChange={(e) => setScores((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-[#E2DDD3] px-2.5 py-1.5 bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Your Feedback *</label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share what made your village stay memorable..."
                className="w-full rounded-lg border border-[#E2DDD3] p-3 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 text-xs font-medium border border-[#E2DDD3] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewBusy}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
              >
                {reviewBusy ? 'Publishing...' : 'Publish Review'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
