import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { LOGO_URL } from './SplashScreen';
import { PWAInstallButton } from './PWAControls';

interface LoginScreenProps {
  onGoogleLogin: () => Promise<void>;
  externalError?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onGoogleLogin, externalError }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not sign in with Google. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const displayError = error || externalError;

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

        <div className="w-full mt-10 rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-5">
          {displayError && (
            <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-left flex items-start gap-2.5 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{displayError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogin}
            disabled={loading}
            className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-3 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {loading ? (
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

          <p className="mt-4 text-xs text-[#A1A1AA] leading-relaxed">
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
