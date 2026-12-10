import React, { useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  linkWithPhoneNumber,
  PhoneAuthProvider,
  RecaptchaVerifier,
  unlink,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { auth } from '../firebase';

interface PhoneVerifyScreenProps {
  currentPhoneNumber?: string;
  isCurrentlyVerified?: boolean;
  onBack: () => void;
  onVerified: (phoneNumber: string) => Promise<void>;
}

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+880', label: 'Bangladesh (+880)' },
  { code: '+1', label: 'USA / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+977', label: 'Nepal (+977)' },
];

function mapFirebasePhoneError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const message = err instanceof Error ? err.message : '';

  if (code.includes('invalid-verification-code')) {
    return 'Incorrect 6-digit code. Please check the SMS and try again.';
  }
  if (code.includes('code-expired') || code.includes('session-expired')) {
    return 'This verification code has expired. Tap Resend code to get a new one.';
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes before trying again.';
  }
  if (code.includes('credential-already-in-use') || code.includes('account-exists-with-different-credential')) {
    return 'This phone number is already linked to a different account.';
  }
  if (code.includes('invalid-phone-number')) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  if (code.includes('captcha-check-failed') || code.includes('invalid-app-credential')) {
    return 'Verification check could not be completed. Refresh and try again.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Phone authentication is not enabled yet in Firebase Console.';
  }
  return message || 'Verification failed. Please try again.';
}

export const PhoneVerifyScreen: React.FC<PhoneVerifyScreenProps> = ({
  currentPhoneNumber,
  isCurrentlyVerified,
  onBack,
  onVerified,
}) => {
  const [step, setStep] = useState<'phone' | 'otp' | 'done'>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaDivId = 'apexfit-recaptcha-container';

  const clearVerifier = () => {
    if (verifierRef.current) {
      try {
        verifierRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      verifierRef.current = null;
    }
    const container = document.getElementById(recaptchaDivId);
    if (container) {
      container.innerHTML = '';
    }
  };

  useEffect(() => {
    return () => {
      clearVerifier();
    };
  }, []);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const sanitizedDigits = phoneInput.replace(/\D/g, '');
  const fullE164 = `${countryCode}${sanitizedDigits}`;

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    if (sanitizedDigits.length !== 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('Please sign in with Google first before verifying your phone.');
      return;
    }

    setSending(true);
    try {
      // If user already had another phone provider linked on this same Google account, unlink first so linking replaces cleanly without creating a second account.
      const hasLinkedPhone = currentUser.providerData.some(
        (p) => p.providerId === PhoneAuthProvider.PROVIDER_ID
      );
      if (hasLinkedPhone && currentUser.phoneNumber === fullE164) {
        await onVerified(fullE164);
        setStep('done');
        return;
      }
      if (hasLinkedPhone) {
        await unlink(currentUser, PhoneAuthProvider.PROVIDER_ID);
      }

      clearVerifier();
      const verifier = new RecaptchaVerifier(auth, recaptchaDivId, {
        size: 'invisible',
      });
      verifierRef.current = verifier;

      const result = await linkWithPhoneNumber(currentUser, fullE164, verifier);
      confirmationRef.current = result;
      setOtpInput('');
      setResendSeconds(30);
      setStep('otp');
    } catch (err) {
      clearVerifier();
      setError(mapFirebasePhoneError(err));
    } finally {
      setSending(false);
    }
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedOtp = otpInput.replace(/\D/g, '');
    if (cleanedOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    if (!confirmationRef.current) {
      setError('Session expired. Please request a new code.');
      setStep('phone');
      return;
    }

    setConfirming(true);
    try {
      await confirmationRef.current.confirm(cleanedOtp);
      await onVerified(fullE164);
      setStep('done');
    } catch (err) {
      setError(mapFirebasePhoneError(err));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center text-white active:scale-95"
          aria-label="Back to profile"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">Verify Phone Number</h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Optional — links to your existing Google account.
          </p>
        </div>
      </div>

      {/* Hidden reCAPTCHA anchor */}
      <div id={recaptchaDivId} />

      {isCurrentlyVerified && currentPhoneNumber && step === 'phone' && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#22C55E]/40 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#22C55E]">Verified</div>
              <div className="text-sm font-bold text-white tabular-nums">{currentPhoneNumber}</div>
            </div>
          </div>
          <span className="text-[11px] text-[#A1A1AA]">Update below if needed</span>
        </div>
      )}

      {step === 'phone' && (
        <form
          onSubmit={handleSendOtp}
          className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>

          <div>
            <h2 className="text-base font-bold text-white">Enter your mobile number</h2>
            <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
              We&apos;ll send a 6-digit SMS code to link this number with your APEX FIT profile.
            </p>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Country Code</label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-sm text-white focus:outline-none focus:border-[#22C55E]"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.code} value={c.code} className="bg-[#0D0D0D]">
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">
              10-digit Phone Number
            </label>
            <div className="flex items-center gap-2">
              <div className="min-h-[50px] px-3.5 rounded-2xl bg-[#161616] border border-[#222222] flex items-center text-sm font-semibold text-[#A1A1AA] tabular-nums">
                {countryCode}
              </div>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                className="flex-1 min-h-[50px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-base font-semibold tracking-wide tabular-nums text-white placeholder-[#A1A1AA]/50 focus:outline-none focus:border-[#22C55E]"
              />
            </div>
            <p className="text-[11px] text-[#A1A1AA] tabular-nums">
              {sanitizedDigits.length} / 10 digits
            </p>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 flex items-start gap-2 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={sending || sanitizedDigits.length !== 10}
            className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
          >
            {sending && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{sending ? 'Sending OTP...' : 'Send 6-digit code'}</span>
          </button>

          <div className="flex items-start gap-2 pt-1 text-[11px] text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
            <span>
              Protected by reCAPTCHA / Play Integrity. Only your verified number is saved to your private account.
            </span>
          </div>
        </form>
      )}

      {step === 'otp' && (
        <form
          onSubmit={handleConfirmOtp}
          className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-white">Enter 6-digit OTP</h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Code sent to <span className="text-white font-semibold tabular-nums">{fullE164}</span>
            </p>
          </div>

          <div>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full min-h-[56px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-center text-2xl font-bold tracking-[0.45em] tabular-nums text-white placeholder-[#A1A1AA]/30 focus:outline-none focus:border-[#22C55E]"
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 flex items-start gap-2 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={confirming || otpInput.length !== 6}
            className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
          >
            {confirming && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{confirming ? 'Verifying...' : 'Verify & Link Number'}</span>
          </button>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setError(null);
              }}
              className="min-h-[44px] px-2 text-xs font-medium text-[#A1A1AA]"
            >
              Change number
            </button>

            <button
              type="button"
              disabled={resendSeconds > 0 || sending}
              onClick={() => handleSendOtp()}
              className="min-h-[44px] px-3 text-xs font-semibold text-[#22C55E] disabled:text-[#A1A1AA] tabular-nums"
            >
              {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend code'}
            </button>
          </div>
        </form>
      )}

      {step === 'done' && (
        <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Phone Number Verified</h2>
            <p className="text-sm text-[#22C55E] font-semibold mt-1 tabular-nums">{fullE164}</p>
            <p className="text-xs text-[#A1A1AA] mt-2 leading-relaxed">
              Your number is now linked to your existing Google account and saved securely.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm active:scale-[0.98]"
          >
            Back to Profile
          </button>
        </div>
      )}
    </div>
  );
};
