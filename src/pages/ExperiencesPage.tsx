import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, Heart, MapPin, MessageSquare, ShieldAlert, Users } from 'lucide-react';
import { DEMO_EXPERIENCES } from '../data/sampleCatalog';
import {
  fetchActiveExperiences,
  fetchUserFavorites,
  getOrCreateConversation,
  sendMessage,
  toggleFavoriteItem,
} from '../services/firestoreService';
import { EXPERIENCE_CATEGORIES, Experience } from '../types';
import { ImageWithFallback } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ExperiencesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, userProfile, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [experiences, setExperiences] = useState<Experience[]>(DEMO_EXPERIENCES);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get('category') || 'all',
  );
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const [inquiryExp, setInquiryExp] = useState<Experience | null>(null);
  const [inquiryNote, setInquiryNote] = useState('');
  const [sendingInquiry, setSendingInquiry] = useState(false);

  useEffect(() => {
    fetchActiveExperiences()
      .then((live) => {
        if (live.length === 0) return;
        const merged = [...live];
        for (const demo of DEMO_EXPERIENCES) {
          if (!merged.some((item) => item.id === demo.id)) merged.push(demo);
        }
        setExperiences(merged);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user || !isEmailVerified) {
      setSavedIds(new Set());
      return;
    }
    fetchUserFavorites(user.uid)
      .then((favs) => {
        setSavedIds(new Set(favs.filter((f) => f.itemType === 'experience').map((f) => f.itemId)));
      })
      .catch(() => {});
  }, [user, isEmailVerified]);

  const filtered = useMemo(() => {
    return experiences.filter((e) => {
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      if (stateFilter !== 'all' && e.state !== stateFilter) return false;
      return true;
    });
  }, [experiences, selectedCategory, stateFilter]);

  const handleToggleSave = async (exp: Experience) => {
    if (!user || !isEmailVerified) {
      showToast('Sign in required', 'Sign in with a verified account to save experiences.', 'info');
      navigate('/auth');
      return;
    }
    const next = await toggleFavoriteItem({
      itemType: 'experience',
      itemId: exp.id,
      title: exp.title,
      subtitle: `${exp.village}, ${exp.state}`,
      imageUrl: exp.imageUrl,
      currentlySaved: savedIds.has(exp.id),
    });
    setSavedIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(exp.id);
      else copy.delete(exp.id);
      return copy;
    });
    showToast(next ? 'Experience saved' : 'Removed from wishlist', exp.title, 'success');
  };

  const handleInquireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryExp || !user || !isEmailVerified) return;
    setSendingInquiry(true);
    try {
      const senderName = userProfile?.displayName || user.displayName || 'Traveller';
      const convId = await getOrCreateConversation({
        travellerId: user.uid,
        travellerName: senderName,
        hostId: inquiryExp.hostId,
        hostName: inquiryExp.hostFamilyName,
        homestayId: inquiryExp.homestayId || inquiryExp.id,
        homestayName: inquiryExp.title,
      });
      await sendMessage(
        {
          id: convId,
          travellerId: user.uid,
          travellerName: senderName,
          hostId: inquiryExp.hostId,
          hostName: inquiryExp.hostFamilyName,
        },
        senderName,
        `Cultural experience inquiry for "${inquiryExp.title}": ${inquiryNote.trim() || 'Could we arrange this during our upcoming village visit?'}`,
      );
      showToast('Inquiry sent to host', 'Continue chatting in your Messages inbox.', 'success');
      setInquiryExp(null);
      setInquiryNote('');
      navigate('/dashboard?tab=messages');
    } catch (err) {
      showToast('Could not send inquiry', err instanceof Error ? err.message : 'Please try again.', 'error');
    } finally {
      setSendingInquiry(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
          Himalayan Cultural Experiences
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
          Participate in Living Mountain Traditions
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#4A524D] leading-relaxed">
          Every cultural activity is voluntary, intimate, and arranged directly with the consent of the local family. Book experiences alongside a homestay stay or arrange a session individually.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-y border-[#E2DDD3] py-4">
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

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by experience category"
          className="rounded-lg border border-[#E2DDD3] bg-white px-3.5 py-2 text-xs font-medium text-[#1E2420] focus:border-[#1B4332] focus:outline-none"
        >
          <option value="all">All 12 Experience Categories</option>
          {EXPERIENCE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((exp) => (
          <article
            key={exp.id}
            className="rounded-xl border border-[#E2DDD3] bg-white overflow-hidden flex flex-col"
          >
            <div className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden">
              <ImageWithFallback
                src={exp.imageUrl}
                alt={exp.title}
                fallbackTitle={exp.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleToggleSave(exp)}
                aria-label={savedIds.has(exp.id) ? 'Remove from saved' : 'Save experience'}
                className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 border border-[#E2DDD3] flex items-center justify-center text-[#2C332F] hover:text-[#B85A3A]"
              >
                <Heart className={`h-4 w-4 ${savedIds.has(exp.id) ? 'fill-[#B85A3A] text-[#B85A3A]' : ''}`} />
              </button>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <p className="text-xs text-[#6B736E]">
                {exp.category}{exp.isDemo ? ' · Sample Listing' : ''}
              </p>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-[#1E2420]">
                {exp.title}
              </h2>
              <p className="mt-1 text-xs text-[#4A524D] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#5C4033]" />
                {exp.village}, {exp.state} · {exp.hostFamilyName}
              </p>

              <p className="mt-3 text-sm text-[#4A524D] leading-relaxed flex-1">
                {exp.description}
              </p>

              <div className="mt-4 space-y-1.5 text-xs text-[#4A524D] border-t border-[#E2DDD3] pt-3">
                <div className="flex items-center justify-between tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#5C4033]" />
                    {exp.duration}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#5C4033]" />
                    Max {exp.maxParticipants} guests
                  </span>
                </div>
                {exp.safetyInfo && (
                  <p className="text-[11px] text-[#6B736E] flex items-start gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#5C4033] shrink-0 mt-0.5" />
                    <span>{exp.safetyInfo}</span>
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between gap-2">
                <div className="tabular-nums">
                  <span className="text-base font-semibold text-[#1E2420]">
                    ₹{exp.pricePerPerson.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-[#6B736E]"> / person</span>
                </div>

                <div className="flex items-center gap-2">
                  {exp.homestayId && (
                    <Link
                      to={`/homestays/${exp.homestayId}`}
                      className="px-3 py-1.5 text-xs font-medium text-[#1B4332] border border-[#1B4332]/30 rounded-lg hover:bg-[#F9F8F5] whitespace-nowrap"
                    >
                      Add to Stay
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!user || !isEmailVerified) {
                        showToast('Sign in required', 'Sign in with a verified account to request an experience.', 'info');
                        navigate('/auth');
                        return;
                      }
                      setInquiryExp(exp);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Request
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Individual Experience Inquiry Modal */}
      {inquiryExp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleInquireSubmit}
            className="w-full max-w-md rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-xl font-semibold text-[#1E2420]">
              Request Experience with {inquiryExp.hostFamilyName}
            </h3>
            <p className="mt-1 text-xs text-[#6B736E]">
              {inquiryExp.title} · ₹{inquiryExp.pricePerPerson} / person · {inquiryExp.duration}
            </p>
            <p className="mt-3 text-xs text-[#4A524D] leading-relaxed">
              Experiences are voluntary and scheduled directly with host family consent. Send your preferred date and participant count.
            </p>
            <textarea
              rows={4}
              value={inquiryNote}
              onChange={(e) => setInquiryNote(e.target.value)}
              placeholder="Preferred date, number of participants, and any dietary or accessibility notes..."
              className="mt-4 w-full rounded-lg border border-[#E2DDD3] p-3 text-sm focus:border-[#1B4332] focus:outline-none"
            />
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setInquiryExp(null)}
                className="px-4 py-2 text-xs font-medium text-[#2C332F] border border-[#E2DDD3] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sendingInquiry}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
              >
                {sendingInquiry ? 'Sending...' : 'Send Request to Host'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
