import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Barcode, Camera, Loader2, Search, X } from 'lucide-react';
import { FoodItem } from '../types';

interface BarcodeScannerModalProps {
  onClose: () => void;
  onSelectFood: (food: FoodItem) => void;
}

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}

interface OpenFoodFactsProduct {
  product_name?: string;
  brands?: string;
  serving_quantity?: number;
  nutriments?: {
    'energy-kcal_100g'?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
  };
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  onClose,
  onSelectFood,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [detectorSupported, setDetectorSupported] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    const supported =
      typeof window !== 'undefined' &&
      'BarcodeDetector' in window &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia);
    setDetectorSupported(supported);
    return () => stopCamera();
  }, []);

  const lookupBarcode = async (rawCode: string) => {
    const code = rawCode.replace(/\D/g, '').trim();
    if (!/^\d{8,14}$/.test(code)) {
      setError('Enter a valid 8 to 14 digit product barcode.');
      return;
    }
    setError(null);
    setLoading(true);
    stopCamera();
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(code)}.json`
      );
      if (!res.ok) {
        throw new Error('Could not reach Open Food Facts right now.');
      }
      const data = (await res.json()) as {
        status?: number;
        product?: OpenFoodFactsProduct;
      };
      if (data.status !== 1 || !data.product) {
        setError('Product not found for that barcode. Try manual search or add a custom food.');
        return;
      }

      const prod = data.product;
      const nut = prod.nutriments || {};
      const title = [prod.brands, prod.product_name].filter(Boolean).join(' ').trim() || `Packaged Item (${code})`;

      const food: FoodItem = {
        id: `off_${code}`,
        bengaliName: '',
        englishName: title.slice(0, 80),
        category: 'Snacks',
        servingSize: 100,
        servingUnit: 'g',
        calories: Math.round(Number(nut['energy-kcal_100g']) || 0),
        protein: Math.round((Number(nut.proteins_100g) || 0) * 10) / 10,
        carbs: Math.round((Number(nut.carbohydrates_100g) || 0) * 10) / 10,
        fat: Math.round((Number(nut.fat_100g) || 0) * 10) / 10,
        fibre: Math.round((Number(nut.fiber_100g) || 0) * 10) / 10,
        servingNote: 'per 100g (Open Food Facts)',
        isCustom: true,
      };
      onSelectFood(food);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Barcode lookup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const startCameraScan = async () => {
    setError(null);
    if (!detectorSupported) {
      setError('Live barcode scanning is not supported in this browser. Enter the barcode digits below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;
      const detector = new DetectorCtor({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
      });

      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          const hit = codes.find((c) => c.rawValue && /^\d{8,14}$/.test(c.rawValue));
          if (hit?.rawValue) {
            await lookupBarcode(hit.rawValue);
          }
        } catch {
          // keep scanning
        }
      }, 450);
    } catch {
      setError('Camera permission denied or unavailable. Enter the barcode digits manually below.');
      stopCamera();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scan barcode"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0F1114] border border-[#1F2937] p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
              <Barcode className="w-3.5 h-3.5" />
              <span>Barcode Nutrition Lookup</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">Scan Packaged Food</h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Powered by Open Food Facts (free &amp; public nutrition database).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close barcode scanner"
            className="w-9 h-9 rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {cameraActive ? (
          <div className="space-y-2">
            <div className="relative rounded-2xl overflow-hidden bg-black border border-[#22C55E]/50 aspect-[4/3]">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-24 rounded-xl border-2 border-[#22C55E]/80 pointer-events-none" />
            </div>
            <button
              type="button"
              onClick={stopCamera}
              className="w-full min-h-[42px] rounded-xl bg-[#121417] border border-[#1F2937] text-xs font-semibold text-white"
            >
              Stop Camera
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startCameraScan}
            disabled={loading}
            className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
          >
            <Camera className="w-4 h-4" />
            <span>
              {detectorSupported ? 'Open Camera Scanner' : 'Try Camera Scanner (or type below)'}
            </span>
          </button>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupBarcode(manualCode);
          }}
          className="space-y-2.5 pt-2 border-t border-[#1F2937]"
        >
          <label className="block text-xs font-semibold text-[#A1A1AA]">
            Or enter barcode digits manually
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              placeholder="e.g. 8901058851754"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="flex-1 min-h-[46px] rounded-xl bg-[#121417] border border-[#1F2937] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#22C55E]"
            />
            <button
              type="submit"
              disabled={loading || !manualCode.trim()}
              className="min-h-[46px] px-4 rounded-xl bg-[#121417] border border-[#22C55E]/40 text-[#22C55E] font-bold text-xs flex items-center gap-1.5 disabled:opacity-40"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Lookup</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
};
