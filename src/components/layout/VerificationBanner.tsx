import { useState } from 'react';
import { MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function VerificationBanner() {
  const { user, isEmailVerified, resendVerification, refreshUserState } = useAuth();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  if (!user || isEmailVerified) return null;

  const handleResend = async () => {
    setBusy(true);
    try {
      await resendVerification();
      showToast('Verification email sent', `Please check ${user.email} and click the verification link.`, 'success');
    } catch (err) {
      showToast('Could not send email', err instanceof Error ? err.message : 'Try again shortly.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setBusy(true);
    try {
      await refreshUserState();
      showToast('Account status refreshed', undefined, 'info');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-b border-[#B85A3A]/30 bg-[#EFECE6] px-4 py-3">
      <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2.5 text-[#2C241E]">
          <MailCheck className="h-4 w-4 text-[#B85A3A] shrink-0" />
          <span>
            Please verify your email address (<strong>{user.email}</strong>) to submit bookings, message hosts, or publish homestays.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={handleResend}
            className="px-3 py-1.5 text-xs font-medium text-[#1B4332] border border-[#1B4332]/30 rounded-lg bg-white hover:bg-[#F9F8F5] whitespace-nowrap"
          >
            Resend Email
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            I Verified
          </button>
        </div>
      </div>
    </div>
  );
}
