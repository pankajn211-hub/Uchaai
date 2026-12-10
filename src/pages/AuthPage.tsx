import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserRole } from '../types';

export function AuthPage() {
  const { signInWithGoogle, loginWithEmail, registerWithEmail, resetPassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [role, setRole] = useState<UserRole>('traveller');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [providerHelp, setProviderHelp] = useState(false);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setProviderHelp(false);
    setBusy(true);
    try {
      await signInWithGoogle(role);
      showToast('Signed in with Google', 'Welcome to Uchaai.', 'success');
      navigate(role === 'host' ? '/host' : '/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setErrorMsg(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setProviderHelp(false);
    setBusy(true);

    try {
      if (mode === 'reset') {
        if (!email.trim()) throw new Error('Enter your email address to reset your password.');
        await resetPassword(email);
        showToast('Password reset email sent', `Check ${email} for reset instructions.`, 'success');
        setMode('login');
      } else if (mode === 'signup') {
        if (!displayName.trim()) throw new Error('Please enter your full name.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await registerWithEmail(email, password, displayName, role);
        showToast(
          'Account created — verify your email',
          'We sent a verification link to your inbox. Please verify before booking or listing.',
          'info',
        );
        navigate(role === 'host' ? '/become-a-host' : '/dashboard');
      } else {
        await loginWithEmail(email, password);
        showToast('Welcome back', 'Signed in successfully.', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed')) {
        setProviderHelp(true);
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in your Firebase project. Use Google Sign-In below or enable Email/Password in the Firebase Console.',
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="rounded-xl border border-[#E2DDD3] bg-white p-6 sm:p-8 shadow-sm">
        <div className="text-center">
          <h1 className="font-display text-3xl font-semibold text-[#1E2420] text-balance">
            {mode === 'signup'
              ? 'Join the Himalayan Community'
              : mode === 'reset'
                ? 'Reset Your Password'
                : 'Sign In to Uchaai'}
          </h1>
          <p className="mt-2 text-sm text-[#4A524D]">
            Connect with verified village families across Uttarakhand and Himachal Pradesh.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-6 grid grid-cols-3 gap-1 rounded-lg bg-[#EFECE6] p-1">
          {(['login', 'signup', 'reset'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setErrorMsg(null);
                setProviderHelp(false);
              }}
              className={`py-2 text-xs font-medium rounded-md transition-colors capitalize ${
                mode === tab
                  ? 'bg-white text-[#1E2420] shadow-sm'
                  : 'text-[#4A524D] hover:text-[#1E2420]'
              }`}
            >
              {tab === 'login' ? 'Log In' : tab === 'signup' ? 'Sign Up' : 'Reset'}
            </button>
          ))}
        </div>

        {/* Role Selector (visible for Sign Up and Google Sign-In intent) */}
        {mode !== 'reset' && (
          <div className="mt-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4033] mb-2">
              I am joining as
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('traveller')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  role === 'traveller'
                    ? 'border-[#1B4332] bg-[#1B4332]/5 text-[#1E2420]'
                    : 'border-[#E2DDD3] text-[#4A524D] hover:border-[#1B4332]/40'
                }`}
              >
                <p className="text-sm font-semibold">Traveller</p>
                <p className="text-xs text-[#6B736E] mt-0.5">Book stays &amp; village experiences</p>
              </button>
              <button
                type="button"
                onClick={() => setRole('host')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  role === 'host'
                    ? 'border-[#1B4332] bg-[#1B4332]/5 text-[#1E2420]'
                    : 'border-[#E2DDD3] text-[#4A524D] hover:border-[#1B4332]/40'
                }`}
              >
                <p className="text-sm font-semibold">Homestay Host</p>
                <p className="text-xs text-[#6B736E] mt-0.5">Welcome guests to your mountain home</p>
              </button>
            </div>
          </div>
        )}

        {/* Primary Google Sign-In */}
        {mode !== 'reset' && (
          <div className="mt-6">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 rounded-lg border border-[#E2DDD3] bg-white hover:bg-[#F9F8F5] text-sm font-medium text-[#1E2420] flex items-center justify-center gap-2.5 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
              Continue with Google
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E2DDD3]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-[#6B736E]">or use email &amp; password</span>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-lg border border-[#B85A3A]/40 bg-[#B85A3A]/5 p-3 text-xs text-[#2C241E] flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-[#B85A3A] shrink-0 mt-0.5" />
            <div>
              <p>{errorMsg}</p>
              {providerHelp && (
                <p className="mt-1.5 text-[#4A524D]">
                  Firebase Console setup: Open <strong>Authentication → Sign-in method → Add new provider → Email/Password</strong> and enable it.
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Kavita Bisht"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#2C332F] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-medium text-[#2C332F] mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-[#E2DDD3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            {busy
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Account'
                : mode === 'reset'
                  ? 'Send Password Reset Link'
                  : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
