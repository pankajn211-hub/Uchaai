import { Link } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';
import { Homestay } from '../types';
import { ImageWithFallback, RatingSummary } from './ui/Primitives';

interface HomestayCardProps {
  homestay: Homestay;
  isSaved?: boolean;
  onToggleSave?: (homestay: Homestay) => void;
}

export function HomestayCard({ homestay, isSaved = false, onToggleSave }: HomestayCardProps) {
  return (
    <article className="group rounded-xl border border-[#E2DDD3] bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col">
      <div className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden">
        <Link to={`/homestays/${homestay.id}`} className="block w-full h-full">
          <ImageWithFallback
            src={homestay.images?.[0]}
            alt={`${homestay.homestayName} in ${homestay.village}, ${homestay.state}`}
            fallbackTitle={homestay.homestayName}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(homestay)}
            aria-label={isSaved ? 'Remove from saved homestays' : 'Save homestay'}
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 border border-[#E2DDD3] flex items-center justify-center text-[#2C332F] hover:text-[#B85A3A] transition-colors"
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#B85A3A] text-[#B85A3A]' : ''}`} />
          </button>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata kicker */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B736E]">
          <span className="truncate">
            {homestay.category}
            {homestay.isDemo ? ' · Sample Listing' : ''}
          </span>
          <RatingSummary rating={homestay.ratingAvg} count={homestay.reviewCount} />
        </div>

        <Link to={`/homestays/${homestay.id}`} className="mt-2 block">
          <h3 className="font-display text-lg font-semibold text-[#1E2420] group-hover:text-[#1B4332] transition-colors line-clamp-1">
            {homestay.homestayName}
          </h3>
        </Link>

        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#4A524D]">
          <MapPin className="h-3.5 w-3.5 text-[#5C4033] shrink-0" />
          <span className="truncate">
            {homestay.village}, {homestay.state} · Hosted by {homestay.hostFamilyName}
          </span>
        </div>

        <p className="mt-3 text-sm text-[#4A524D] line-clamp-2 leading-relaxed flex-1">
          {homestay.description}
        </p>

        <div className="mt-4 pt-4 border-t border-[#E2DDD3] flex items-center justify-between gap-3">
          <div className="tabular-nums">
            <span className="text-base font-semibold text-[#1E2420]">
              ₹{homestay.pricePerNight.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-[#6B736E]"> / night</span>
          </div>

          <Link
            to={`/homestays/${homestay.id}`}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
          >
            View Homestay
          </Link>
        </div>
      </div>
    </article>
  );
}
