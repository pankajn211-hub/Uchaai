import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { HimalayanState } from '../types';
import { StatusText } from '../components/ui/Primitives';

export function BecomeHostPage() {
  const { user, isEmailVerified, hostProfile, submitHostApplication } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [familyName, setFamilyName] = useState('');
  const [primaryHostName, setPrimaryHostName] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState<HimalayanState>('Uttarakhand');
  const [languages, setLanguages] = useState('Hindi, Kumaoni, English');
  const [familyStory, setFamilyStory] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [idVerificationRef, setIdVerificationRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (hostProfile) {
      setFamilyName(hostProfile.familyName || '');
      setPrimaryHostName(hostProfile.primaryHostName || '');
      setVillage(hostProfile.village || '');
      setDistrict(hostProfile.district || '');
      setState(hostProfile.state || 'Uttarakhand');
      setLanguages((hostProfile.languagesSpoken || []).join(', '));
      setFamilyStory(hostProfile.familyStory || '');
      setEmergencyPhone(hostProfile.emergencyPhone || '');
      setIdVerificationRef(hostProfile.idVerificationRef || '');
    } else if (user?.displayName) {
      setPrimaryHostName(user.displayName);
    }
  }, [hostProfile, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!isEmailVerified) {
      showToast('Email verification required', 'Please verify your email address first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitHostApplication({
        familyName,
        primaryHostName,
        village,
        district,
        state,
        languagesSpoken: languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        familyStory,
        emergencyPhone,
        idVerificationRef,
      });
      showToast('Host application saved', 'You can now manage listings in your Host Dashboard.', 'success');
      navigate('/host');
    } catch (err) {
      showToast('Submission failed', err instanceof Error ? err.message : 'Please check all fields.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
        Host Onboarding
      </p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E2420] text-balance">
        Welcome Travellers Into Your Himalayan Home
      </h1>
      <p className="mt-3 text-sm sm:text-base text-[#4A524D] leading-relaxed">
        Whether you run an ancestral stone cottage in Kumaon or a Kathkuni apple orchard home in Himachal, submit your family profile to begin listing rooms and cultural experiences.
      </p>

      {hostProfile && (
        <div className="mt-6 rounded-xl border border-[#E2DDD3] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
            <div>
              <p className="text-sm font-semibold text-[#1E2420]">
                Host Application Status:{' '}
                <StatusText status={hostProfile.verificationStatus} />
              </p>
              <p className="text-xs text-[#6B736E]">
                You can already add draft or published homestays in the Host Dashboard while admin verification completes.
              </p>
            </div>
          </div>
          <Link
            to="/host"
            className="px-4 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] whitespace-nowrap"
          >
            Go to Host Dashboard
          </Link>
        </div>
      )}

      {!user ? (
        <div className="mt-8 rounded-xl border border-[#E2DDD3] bg-white p-8 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#1E2420]">
            Sign in to register as a Host
          </h2>
          <p className="mt-2 text-sm text-[#4A524D]">
            Create a free account or sign in with Google to submit your village homestay profile.
          </p>
          <Link
            to="/auth"
            className="mt-5 inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326]"
          >
            Sign In / Create Account
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 rounded-xl border border-[#E2DDD3] bg-white p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Host Family Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="e.g. Rawat Family"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Primary Host Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={primaryHostName}
                onChange={(e) => setPrimaryHostName(e.target.value)}
                placeholder="e.g. Mohan Singh Rawat"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">State *</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value as HimalayanState)}
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm bg-white focus:border-[#1B4332] focus:outline-none"
              >
                <option value="Uttarakhand">Uttarakhand</option>
                <option value="Himachal Pradesh">Himachal Pradesh</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">District *</label>
              <input
                type="text"
                required
                minLength={2}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Pithoragarh or Kullu"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Village Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g. Sarmoli or Jibhi"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Languages Spoken (comma-separated)</label>
              <input
                type="text"
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="Hindi, Garhwali, English"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Emergency Phone Number *</label>
              <input
                type="tel"
                required
                minLength={6}
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">
              Homestay Registration / Panchayat Verification Reference
            </label>
            <input
              type="text"
              value={idVerificationRef}
              onChange={(e) => setIdVerificationRef(e.target.value)}
              placeholder="e.g. UK-HOMESTAY-2026-0412 or Gram Panchayat certificate note"
              className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">
              Your Family &amp; Home Story * (min 10 characters)
            </label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={familyStory}
              onChange={(e) => setFamilyStory(e.target.value)}
              placeholder="Tell guests about your family, how old your home is, what crops you grow, and what daily village life feels like..."
              className="w-full rounded-lg border border-[#E2DDD3] p-3.5 text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#6B736E]">
              <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
              Zero listing fees for village families
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-medium transition-colors"
            >
              {submitting ? 'Saving Profile...' : hostProfile ? 'Update Host Profile' : 'Submit Host Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
