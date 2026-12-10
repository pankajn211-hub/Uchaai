import { Link } from 'react-router-dom';
import { AlertTriangle, HeartHandshake, Leaf, PhoneCall, ShieldCheck } from 'lucide-react';
import { IMG_KUMAON } from '../data/sampleCatalog';
import { ImageWithFallback } from '../components/ui/Primitives';

export function OurStoryPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#5C4033]">
        Our Story &amp; Charter
      </p>
      <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold text-[#1E2420] text-balance">
        Do Not Just Visit the Himalayas. Live the Himalayan Life.
      </h1>
      <p className="mt-4 text-base text-[#4A524D] leading-relaxed max-w-3xl">
        Uchaai began with a simple conviction: mountain villages thrive when hospitality stays inside family kitchens and heritage homes rather than pouring into concrete highway resorts.
      </p>

      <div className="mt-10 rounded-xl overflow-hidden border border-[#E2DDD3] bg-[#EFECE6]">
        <ImageWithFallback
          src={IMG_KUMAON}
          alt="Traditional Kumaon stone and wood veranda overlooking misty Himalayan valleys"
          className="w-full h-[360px] object-cover"
        />
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
          <HeartHandshake className="h-6 w-6 text-[#1B4332]" />
          <h2 className="mt-3 font-display text-xl font-semibold text-[#1E2420]">
            Rural Livelihoods First
          </h2>
          <p className="mt-2 text-sm text-[#4A524D] leading-relaxed">
            Hosts set their own nightly tariffs, choose when to open their guest rooms, and arrange meals and local walks directly—ensuring economic value supports rural households, local farmers, and village artisans.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
          <Leaf className="h-6 w-6 text-[#1B4332]" />
          <h2 className="mt-3 font-display text-xl font-semibold text-[#1E2420]">
            Ecological &amp; Cultural Stewardship
          </h2>
          <p className="mt-2 text-sm text-[#4A524D] leading-relaxed">
            We promote zero single-use plastics, water conservation in high-altitude springs, local food sourcing, and strict respect for wildlife sanctuaries, sacred groves, private fields, and restricted border areas.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
          <ShieldCheck className="h-6 w-6 text-[#1B4332]" />
          <h2 className="mt-3 font-display text-xl font-semibold text-[#1E2420]">
            Host &amp; Property Verification
          </h2>
          <p className="mt-2 text-sm text-[#4A524D] leading-relaxed">
            New host families submit village verification details, emergency contact numbers, and accurate heating, bathroom, and accessibility notes reviewed by platform administrators before receiving verified status.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2DDD3] bg-white p-6">
          <PhoneCall className="h-6 w-6 text-[#5C4033]" />
          <h2 className="mt-3 font-display text-xl font-semibold text-[#1E2420]">
            Mountain Safety &amp; Reporting
          </h2>
          <p className="mt-2 text-sm text-[#4A524D] leading-relaxed">
            In high-altitude regions like Spiti, Mana, and Chitkul, allow acclimatisation days and share emergency contacts in your Traveller Dashboard. National emergency helpline: 112 · Disaster response: 1070 / 1077.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-[#B85A3A]/30 bg-[#EFECE6]/70 p-6 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-[#B85A3A] shrink-0 mt-0.5" />
        <div className="text-sm text-[#2C241E]">
          <p className="font-semibold">Demonstration Content Notice</p>
          <p className="mt-1 text-xs text-[#4A524D] leading-relaxed">
            All sample homestay listings, fictional family profiles, and sample reviews are clearly marked as demonstration content. Fictional hosts are never presented as verified real individuals.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-4">
        <Link
          to="/homestays"
          className="px-5 py-2.5 rounded-lg bg-[#1B4332] text-white text-sm font-medium hover:bg-[#143326]"
        >
          Explore Homestays
        </Link>
        <Link
          to="/become-a-host"
          className="px-5 py-2.5 rounded-lg border border-[#E2DDD3] bg-white text-[#1E2420] text-sm font-medium hover:bg-[#F9F8F5]"
        >
          Apply as a Village Host
        </Link>
      </div>
    </div>
  );
}
