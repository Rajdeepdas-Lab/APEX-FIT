import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Flame,
  Loader2,
  MapPin,
  Pause,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import { GpsRunPoint, GpsRunRecord } from '../types/muscleDrive';
import {
  downsampleRoute,
  formatDurationClock,
  formatPaceMinPerKm,
  haversineDistanceKm,
} from '../utils/soloHelpers';

interface GpsRunTrackerProps {
  uid: string;
  userWeightKg: number;
  runs: GpsRunRecord[];
  onSaveRun: (run: Omit<GpsRunRecord, 'id' | 'ownerId'>) => Promise<void>;
  onDeleteRun: (runId: string) => Promise<void>;
  onBack?: () => void;
}

function buildRouteSvgPoints(route: GpsRunPoint[], width = 280, height = 140): string {
  if (route.length < 2) return '';
  const lats = route.map((p) => p.lat);
  const lngs = route.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const spanLat = Math.max(0.0002, maxLat - minLat);
  const spanLng = Math.max(0.0002, maxLng - minLng);
  const pad = 16;

  return route
    .map((p) => {
      const x = pad + ((p.lng - minLng) / spanLng) * (width - pad * 2);
      const y = height - pad - ((p.lat - minLat) / spanLat) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const GpsRunTracker: React.FC<GpsRunTrackerProps> = ({
  userWeightKg,
  runs,
  onSaveRun,
  onDeleteRun,
  onBack,
}) => {
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [route, setRoute] = useState<GpsRunPoint[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [manualKmInput, setManualKmInput] = useState('');
  const [manualMinInput, setManualMinInput] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const startedAtIsoRef = useRef<string>('');
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopWatch = () => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopWatch();
  }, []);

  const startTracking = () => {
    setGpsError(null);
    setSavedNotice(null);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError('GPS is not supported on this browser. You can log your run distance manually below.');
      return;
    }

    if (status === 'idle') {
      startedAtIsoRef.current = new Date().toISOString();
      setRoute([]);
      setDistanceKm(0);
      setElapsedSec(0);
    }

    setStatus('running');

    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const point: GpsRunPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          t: Date.now(),
        };
        setRoute((prev) => {
          if (prev.length === 0) return [point];
          const last = prev[prev.length - 1];
          const delta = haversineDistanceKm(last, point);
          // Ignore tiny jitter (<3m) or wild teleport spikes (>0.3km per tick)
          if (delta < 0.003 || delta > 0.3) return prev;
          setDistanceKm((d) => Number((d + delta).toFixed(4)));
          return [...prev, point];
        });
      },
      (err) => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Enable GPS or log your run manually below.'
            : 'Unable to lock GPS signal right now. You can log distance manually below.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  };

  const pauseTracking = () => {
    stopWatch();
    setStatus('paused');
  };

  const estCalories = useMemo(() => {
    return Math.max(0, Math.round(distanceKm * Math.max(40, userWeightKg || 70) * 1.03));
  }, [distanceKm, userWeightKg]);

  const paceSecPerKm = distanceKm > 0.02 ? elapsedSec / distanceKm : 0;
  const polylinePoints = useMemo(() => buildRouteSvgPoints(route), [route]);

  const handleStopAndSave = async () => {
    stopWatch();
    if (distanceKm < 0.02 && elapsedSec < 10) {
      setStatus('idle');
      setRoute([]);
      setDistanceKm(0);
      setElapsedSec(0);
      return;
    }

    setSaving(true);
    try {
      const safeDist = Number(Math.max(0.01, distanceKm).toFixed(2));
      const safeDuration = Math.max(1, elapsedSec);
      await onSaveRun({
        startedAt: startedAtIsoRef.current || new Date().toISOString(),
        endedAt: new Date().toISOString(),
        durationSec: safeDuration,
        distanceKm: safeDist,
        avgPaceSecPerKm: safeDist > 0 ? Math.round(safeDuration / safeDist) : 0,
        estimatedCalories: Math.max(1, Math.round(safeDist * Math.max(40, userWeightKg || 70) * 1.03)),
        route: downsampleRoute(route, 300),
      });
      setStatus('idle');
      setRoute([]);
      setDistanceKm(0);
      setElapsedSec(0);
      setSavedNotice('Run saved privately to your device & account.');
    } finally {
      setSaving(false);
    }
  };

  const handleManualSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const km = Number(manualKmInput);
    const mins = Number(manualMinInput);
    if (!km || km <= 0 || km > 200 || !mins || mins <= 0 || mins > 1000) {
      setGpsError('Enter valid distance (km) and duration (minutes).');
      return;
    }
    setGpsError(null);
    setSaving(true);
    try {
      const durationSec = Math.round(mins * 60);
      await onSaveRun({
        startedAt: new Date(Date.now() - durationSec * 1000).toISOString(),
        endedAt: new Date().toISOString(),
        durationSec,
        distanceKm: Number(km.toFixed(2)),
        avgPaceSecPerKm: Math.round(durationSec / km),
        estimatedCalories: Math.round(km * Math.max(40, userWeightKg || 70) * 1.03),
        route: [],
      });
      setManualKmInput('');
      setManualMinInput('');
      setSavedNotice('Manual run saved privately.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {onBack && (
        <button
          type="button"
          onClick={() => {
            stopWatch();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Workout</span>
        </button>
      )}

      <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
              <MapPin className="w-3.5 h-3.5" />
              <span>Private GPS Run Tracker</span>
            </div>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Routes stay 100% private to your account. +10 personal XP/km (cap +100/day).
            </p>
          </div>
        </div>

        {/* SVG Route Preview */}
        <div className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3 flex flex-col items-center justify-center min-h-[150px]">
          {polylinePoints ? (
            <svg viewBox="0 0 280 140" className="w-full h-[140px]">
              <polyline
                fill="none"
                stroke="#22C55E"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            </svg>
          ) : (
            <div className="text-center space-y-1.5 py-6">
              <MapPin className="w-7 h-7 text-[#22C55E]/70 mx-auto" />
              <p className="text-xs text-[#A1A1AA]">
                {status === 'running'
                  ? 'Waiting for GPS movement points...'
                  : 'Your private outdoor route line appears here.'}
              </p>
            </div>
          )}
        </div>

        {/* Live Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center tabular-nums">
          <div className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Distance</div>
            <div className="text-xl font-bold text-[#22C55E] mt-0.5">
              {distanceKm.toFixed(2)} km
            </div>
          </div>
          <div className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Time</div>
            <div className="text-xl font-bold text-white mt-0.5">
              {formatDurationClock(elapsedSec)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Pace</div>
            <div className="text-xl font-bold text-white mt-0.5">
              {formatPaceMinPerKm(paceSecPerKm)}
            </div>
            <div className="text-[10px] text-[#A1A1AA]">min/km</div>
          </div>
          <div className="rounded-2xl bg-[#121417] border border-[#1F2937] p-3">
            <div className="text-[11px] text-[#A1A1AA]">Est. Burn</div>
            <div className="text-xl font-bold text-[#F97316] mt-0.5 flex items-center justify-center gap-1">
              <Flame className="w-4 h-4" />
              {estCalories}
            </div>
          </div>
        </div>

        {gpsError && (
          <div className="rounded-2xl bg-[#F97316]/10 border border-[#F97316]/35 p-3 text-xs text-[#F97316] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{gpsError}</span>
          </div>
        )}

        {savedNotice && (
          <div className="rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/35 p-3 text-xs text-[#22C55E]">
            {savedNotice}
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-2.5">
          {status === 'running' ? (
            <button
              type="button"
              onClick={pauseTracking}
              className="flex-1 min-h-[48px] rounded-2xl bg-[#121417] border border-[#1F2937] text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <Pause className="w-4 h-4 text-[#22C55E]" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startTracking}
              className="flex-1 min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>{status === 'paused' ? 'Resume Run' : 'Start GPS Run'}</span>
            </button>
          )}

          {status !== 'idle' && (
            <button
              type="button"
              disabled={saving}
              onClick={handleStopAndSave}
              className="min-h-[48px] px-5 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-400 font-bold text-sm flex items-center justify-center gap-1.5"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Square className="w-4 h-4 fill-red-400" />
              )}
              <span>Stop &amp; Save</span>
            </button>
          )}
        </div>

        {/* Manual Fallback */}
        <form onSubmit={handleManualSave} className="pt-3 border-t border-[#1F2937] space-y-2.5">
          <div className="text-xs font-semibold text-[#A1A1AA]">
            No GPS signal? Log an outdoor run manually
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="0.1"
              min="0.1"
              max="200"
              placeholder="Distance km"
              value={manualKmInput}
              onChange={(e) => setManualKmInput(e.target.value)}
              className="min-h-[42px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-xs text-white focus:outline-none focus:border-[#22C55E]"
            />
            <input
              type="number"
              step="1"
              min="1"
              max="1000"
              placeholder="Minutes"
              value={manualMinInput}
              onChange={(e) => setManualMinInput(e.target.value)}
              className="min-h-[42px] rounded-xl bg-[#121417] border border-[#1F2937] px-3 text-xs text-white focus:outline-none focus:border-[#22C55E]"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-[#121417] border border-[#22C55E]/40 text-[#22C55E] font-bold text-xs"
            >
              Log Run
            </button>
          </div>
        </form>
      </div>

      {/* Private Run History */}
      <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Your Private Run Log</h3>
          <span className="text-[11px] text-[#A1A1AA] tabular-nums">{runs.length} runs</span>
        </div>

        {runs.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-3 text-center">
            No runs logged yet. Start a solo GPS run or add one manually above.
          </p>
        ) : (
          <div className="divide-y divide-[#1F2937]">
            {runs.map((run) => {
              const dateStr = new Date(run.startedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });
              const pts = buildRouteSvgPoints(run.route || [], 96, 44);
              return (
                <div
                  key={run.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 h-11 rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center shrink-0">
                      {pts ? (
                        <svg viewBox="0 0 96 44" className="w-14 h-9">
                          <polyline
                            fill="none"
                            stroke="#22C55E"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={pts}
                          />
                        </svg>
                      ) : (
                        <MapPin className="w-4 h-4 text-[#22C55E]/70" />
                      )}
                    </div>
                    <div className="min-w-0 tabular-nums">
                      <div className="text-sm font-bold text-white">
                        {run.distanceKm.toFixed(2)} km · {formatDurationClock(run.durationSec)}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        {dateStr} · {formatPaceMinPerKm(run.avgPaceSecPerKm)} /km · {run.estimatedCalories} kcal
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRun(run.id)}
                    aria-label="Delete run"
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-red-400 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
