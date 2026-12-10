import React, { useState } from 'react';
import { Mountain, Star } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className,
  fallbackTitle,
  ...props
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center bg-[#EFECE6] text-[#5C4033] p-6 text-center',
          className,
        )}
        role="img"
        aria-label={alt || fallbackTitle || 'Himalayan homestay visual'}
      >
        <Mountain className="h-8 w-8 mb-2 opacity-60" strokeWidth={1.5} />
        {fallbackTitle && (
          <span className="font-display text-sm font-medium text-[#2C332F] line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...props}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-[#E2DDD3] bg-white overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-[#EFECE6]" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-1/2 bg-[#EFECE6] rounded" />
        <div className="h-5 w-3/4 bg-[#EFECE6] rounded" />
        <div className="h-4 w-full bg-[#EFECE6] rounded" />
        <div className="h-4 w-2/3 bg-[#EFECE6] rounded" />
      </div>
    </div>
  );
}

export function RatingSummary({
  rating,
  count,
}: {
  rating?: number;
  count?: number;
}) {
  const displayRating = rating && rating > 0 ? rating.toFixed(1) : 'New';
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2C332F] tabular-nums">
      <Star className="h-3.5 w-3.5 fill-[#B85A3A] text-[#B85A3A]" />
      <span>{displayRating}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-[#6B736E]">({count})</span>
      )}
    </span>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E2DDD3] bg-white p-6 shadow-xl">
        <h3 className="font-display text-xl font-semibold text-[#1E2420]">{title}</h3>
        <p className="mt-2 text-sm text-[#4A524D] leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#2C332F] border border-[#E2DDD3] rounded-lg hover:bg-[#F9F8F5] transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap ${
              variant === 'danger'
                ? 'bg-[#B85A3A] hover:bg-[#9E492D]'
                : 'bg-[#1B4332] hover:bg-[#143326]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function StatusText({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const normalized = status.toLowerCase();
  const colorClass =
    normalized === 'confirmed' || normalized === 'approved' || normalized === 'published' || normalized === 'completed' || normalized === 'active' || normalized === 'resolved'
      ? 'text-[#1B4332]'
      : normalized === 'rejected' || normalized === 'cancelled' || normalized === 'suspended'
        ? 'text-[#B85A3A]'
        : 'text-[#5C4033]';

  return (
    <span className={`text-xs font-semibold uppercase tracking-wide ${colorClass}`}>
      {label || status.replace(/_/g, ' ')}
    </span>
  );
}
