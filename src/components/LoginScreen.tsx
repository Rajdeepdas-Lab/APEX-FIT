import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { LOGO_URL } from './SplashScreen';
import { PWAInstallButton } from './PWAControls';
import { AuthUiError, formatAuthError } from '../services/authService';

interface LoginScreenProps {
  onGoogleLogin: (options?: { forceRedirect?: boolean }) => Promise<void>;
  onGuestLogin: () => Promise<void>;
  externalError?: AuthUiError | null;
  resolvingRedirect?: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onGoogleLogin,
  onGuestLogin,
  externalError = null,
  resolvingRedirect = false,
}) => {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [redirectLoading, setRedirectLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [localError, setLocalError] = useState<AuthUiError | null>(null);

  const busy = googleLoading || redirectLoading || guestLoading || resolvingRedirect;
  const displayError = localError || externalError;

  const handleGoogle = async (forceRedirect = false) => {
    setLocalError(null);
    if (forceRedirect) {
      setRedirectLoading(true);
    } else {
      setGoogleLoading(true);
    }
    try {
      await onGoogleLogin({ forceRedirect });
    } catch (err) {
      setLocalError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
      setRedirectLoading(false);
    }
  };

  const handleGuest = async () => {
    setLocalError(null);
    setGuestLoading(true);
    try {
      await onGuestLogin();
    } catch (err) {
      setLocalError(formatAuthError(err));
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between px-5 py-10 max-w-md mx-auto">
      <div className="flex justify-end">
        <PWAInstallButton variant="compact" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col items-center text-center my-auto"
      >
        <img
          src={LOGO_URL}
          alt="APEX FIT Logo"
          referrerPolicy="no-referrer"
          className="w-24 h-24 rounded-[24px] object-contain mb-6"
        />

        <h1 className="text-3xl font-bold tracking-tight text-white">APEX FIT</h1>
        <p className="mt-2.5 text-sm text-[#A1A1AA] max-w-[280px] leading-relaxed">
          Train smart. Eat right. Stay consistent.
        </p>

        <div className="w-full mt-9 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
          {resolvingRedirect && (
            <div className="mb-4 rounded-xl bg-[#161616] border border-[#222222] p-3.5 flex items-center gap-3 text-left text-xs text-white">
              <Loader2 className="w-4 h-4 animate-spin text-[#22C55E] shrink-0" />
              <span>Completing Google sign-in...</span>
            </div>
          )}

          {displayError && (
            <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 text-left space-y-2">
              <div className="flex items-start gap-2.5 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-red-300">{displayError.title}</div>
                  <p className="leading-relaxed text-red-200/90">{displayError.message}</p>
                </div>
              </div>

              {displayError.hostname && (
                <div className="rounded-lg bg-black/70 border border-[#222222] px-2.5 py-2 text-[11px] space-y-1">
                  <div className="text-[#A1A1AA]">Current domain:</div>
                  <code className="block font-mono text-[#22C55E] break-all">
                    {displayError.hostname}
                  </code>
                  {displayError.developerHint && (
                    <p className="text-[#A1A1AA] leading-relaxed pt-0.5">
                      {displayError.developerHint}
                    </p>
                  )}
                </div>
              )}

              {!displayError.hostname && displayError.developerHint && (
                <p className="text-[11px] text-[#A1A1AA] leading-relaxed pl-6">
                  {displayError.developerHint}
                </p>
              )}

              {displayError.canRetryRedirect && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleGoogle(true)}
                  className="w-full min-h-[38px] rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {redirectLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#22C55E]" />
                  ) : (
                    <ExternalLink className="w-3.5 h-3.5 text-[#22C55E]" />
                  )}
                  <span>Sign in via redirect</span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleGoogle(false)}
            disabled={busy}
            className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-3 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {googleLoading || resolvingRedirect ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#000000"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleGoogle(true)}
            className="mt-2.5 w-full min-h-[36px] text-xs text-[#A1A1AA] hover:text-white transition-colors disabled:opacity-50"
          >
            {redirectLoading ? 'Opening Google redirect...' : 'Having popup trouble? Use redirect sign-in'}
          </button>

          <div className="my-3.5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#222222]" />
            <span className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">or</span>
            <div className="h-px flex-1 bg-[#222222]" />
          </div>

          <button
            type="button"
            onClick={handleGuest}
            disabled={busy}
            className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2.5 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {guestLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#22C55E]" />
                <span>Starting Beta mode...</span>
              </>
            ) : (
              <>
                <UserCheck className="w-4 h-4 text-[#22C55E]" />
                <span>Continue as Guest / Beta Tester</span>
              </>
            )}
          </button>

          <p className="mt-3 text-[11px] text-[#A1A1AA] leading-relaxed">
            Beta mode saves your workouts, meals, and activity locally so you can test right away.
          </p>

          <p className="mt-3 text-xs text-[#A1A1AA] leading-relaxed">
            100% free forever. No ads, no paywalls, no subscriptions.
          </p>
        </div>
      </motion.div>

      <div className="flex items-start gap-2.5 text-xs text-[#A1A1AA] px-2">
        <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
        <p>
          Your health metrics, meals, and workout logs are stored privately for your own account only.
        </p>
      </div>
    </div>
  );
};
