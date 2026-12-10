import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  X,
  Loader2,
  AlertCircle,
  Minus,
  Plus,
  Check,
} from 'lucide-react';
import {
  CalculatedTargets,
  FoodNameDisplayMode,
  LoggedFoodEntry,
  MealType,
  PermissionKey,
  PermissionStatusState,
  ScannedFoodItem,
} from '../types';
import { getFoodDisplayLines } from '../data/foods';
import { scanFoodPhoto } from '../services/apiService';
import {
  checkSinglePermission,
  isPermissionDeferred,
} from '../services/permissionsService';
import {
  PermissionDeferredBanner,
  PermissionPromptCard,
} from './PermissionPromptCard';

interface FoodScannerModalProps {
  targets: CalculatedTargets;
  consumedCalories: number;
  initialMeal: MealType;
  foodNameDisplay?: FoodNameDisplayMode;
  onClose: () => void;
  onAddEntries: (entries: LoggedFoodEntry[]) => Promise<void>;
}

async function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: 'image/jpeg', dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const FoodScannerModal: React.FC<FoodScannerModalProps> = ({
  targets,
  consumedCalories,
  initialMeal,
  foodNameDisplay = 'both',
  onClose,
  onAddEntries,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [friendlyStatus, setFriendlyStatus] = useState<string | null>(null);
  const [items, setItems] = useState<ScannedFoodItem[]>([]);
  const [mealComment, setMealComment] = useState<string>('');
  const [selectedMeal, setSelectedMeal] = useState<MealType>(initialMeal);
  const [saving, setSaving] = useState(false);

  const [pendingPerm, setPendingPerm] = useState<{
    key: PermissionKey;
    status: PermissionStatusState;
  } | null>(null);
  const [cameraDeferred, setCameraDeferred] = useState(() => isPermissionDeferred('camera'));
  const [photosDeferred, setPhotosDeferred] = useState(() => isPermissionDeferred('photos'));

  useEffect(() => {
    setCameraDeferred(isPermissionDeferred('camera'));
    setPhotosDeferred(isPermissionDeferred('photos'));
  }, []);

  const handleRequestAction = async (key: 'camera' | 'photos') => {
    const status = await checkSinglePermission(key);
    if (status === 'granted') {
      if (key === 'camera') cameraInputRef.current?.click();
      else galleryInputRef.current?.click();
      return;
    }
    setPendingPerm({ key, status });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFriendlyStatus(null);
    setItems([]);
    setMealComment('');

    try {
      setScanning(true);
      const { base64, mimeType, dataUrl } = await compressImageToBase64(file);
      setPreviewUrl(dataUrl);
      const result = await scanFoodPhoto(base64, mimeType, targets, consumedCalories);

      if (!result.isFood || result.isBlurry || result.items.length === 0) {
        setFriendlyStatus(
          result.statusMessage ||
            'That photo looks blurry or does not show a meal clearly. Please try a brighter, closer photo.'
        );
      } else {
        setItems(result.items);
        setMealComment(result.mealComment);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not scan photo. Please check your connection and try again.'
      );
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  const updatePortion = (idx: number, delta: number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              portionMultiplier: Math.max(
                0.25,
                Math.min(10, Number((item.portionMultiplier + delta).toFixed(2)))
              ),
            }
          : item
      )
    );
  };

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => ({
        calories: acc.calories + item.caloriesPerServing * item.portionMultiplier,
        protein: acc.protein + item.proteinPerServing * item.portionMultiplier,
        carbs: acc.carbs + item.carbsPerServing * item.portionMultiplier,
        fat: acc.fat + item.fatPerServing * item.portionMultiplier,
        fibre: acc.fibre + item.fibrePerServing * item.portionMultiplier,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }
    );
  }, [items]);

  const handleAddMeal = async () => {
    if (items.length === 0) return;
    setSaving(true);
    try {
      const entries: LoggedFoodEntry[] = items.map((item, idx) => ({
        id: `scan_${Date.now()}_${idx}`,
        mealType: selectedMeal,
        foodId: item.matchedDatabaseId || `ai_${Date.now()}_${idx}`,
        name: item.englishName,
        bengaliName: item.bengaliName,
        servings: item.portionMultiplier,
        servingSize: Math.round(item.servingSize * item.portionMultiplier),
        servingUnit: item.servingUnit,
        calories: Math.round(item.caloriesPerServing * item.portionMultiplier),
        protein: Math.round(item.proteinPerServing * item.portionMultiplier * 10) / 10,
        carbs: Math.round(item.carbsPerServing * item.portionMultiplier * 10) / 10,
        fat: Math.round(item.fatPerServing * item.portionMultiplier * 10) / 10,
        fibre: Math.round(item.fibrePerServing * item.portionMultiplier * 10) / 10,
        source: item.source,
      }));
      await onAddEntries(entries);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log scanned meal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#222222] flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">AI Food Photo Scanner</h2>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#121212] border border-[#222222] flex items-center justify-center text-white"
          aria-label="Close scanner"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Upload Controls */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleRequestAction('camera')}
            disabled={scanning}
            className="min-h-[54px] rounded-2xl bg-[#22C55E] text-black font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
          >
            <Camera className="w-4 h-4" />
            <span>Take Photo</span>
          </button>
          <button
            type="button"
            onClick={() => handleRequestAction('photos')}
            disabled={scanning}
            className="min-h-[54px] rounded-2xl bg-[#121212] border border-[#222222] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Gallery</span>
          </button>
        </div>

        {cameraDeferred && (
          <PermissionDeferredBanner
            permissionKey="camera"
            message="Camera access is turned off. Enable it to snap meal photos."
            onEnable={() => handleRequestAction('camera')}
          />
        )}

        {photosDeferred && (
          <PermissionDeferredBanner
            permissionKey="photos"
            message="Photos access is turned off. Enable it to pick from gallery."
            onEnable={() => handleRequestAction('photos')}
          />
        )}

        {previewUrl && (
          <div className="rounded-[20px] overflow-hidden border border-[#222222] bg-[#0D0D0D]">
            <img
              src={previewUrl}
              alt="Scanned meal preview"
              className="w-full max-h-60 object-cover"
            />
          </div>
        )}

        {scanning && (
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-8 flex flex-col items-center text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#22C55E]" />
            <p className="mt-3 text-sm font-medium text-white">
              Identifying dishes & matching West Bengal database...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {friendlyStatus && (
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#F97316]/40 p-5 text-center">
            <AlertCircle className="w-7 h-7 text-[#F97316] mx-auto mb-2" />
            <h3 className="text-sm font-bold text-white">Could not read plate clearly</h3>
            <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">{friendlyStatus}</p>
          </div>
        )}

        {!previewUrl && !scanning && (
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Snap your plate or choose a photo from your gallery. We automatically match Bengali dishes against the APEX FIT 110-food guide whenever possible.
            </p>
          </div>
        )}

        {items.length > 0 && (
          <>
            {/* Detected Items */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">Detected Foods</h3>
              {items.map((item, idx) => {
                const lines = getFoodDisplayLines(
                  item.bengaliName,
                  item.englishName,
                  foodNameDisplay
                );
                return (
                <div
                  key={`${item.englishName}-${idx}`}
                  className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{lines.primary}</div>
                      {lines.secondary && (
                        <div className="text-xs text-white/75">{lines.secondary}</div>
                      )}
                      <div
                        className={`text-[11px] font-medium mt-0.5 ${
                          item.source === 'database' ? 'text-[#22C55E]' : 'text-[#F97316]'
                        }`}
                      >
                        {item.source === 'database' ? 'From APEX FIT database' : 'AI estimate'} ·{' '}
                        {item.portionLabel}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-[#F97316]">
                        {Math.round(item.caloriesPerServing * item.portionMultiplier)} kcal
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="text-xs text-[#A1A1AA] tabular-nums">
                      P {(item.proteinPerServing * item.portionMultiplier).toFixed(1)}g · C{' '}
                      {(item.carbsPerServing * item.portionMultiplier).toFixed(1)}g · F{' '}
                      {(item.fatPerServing * item.portionMultiplier).toFixed(1)}g
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updatePortion(idx, -0.25)}
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
                        aria-label="Decrease portion"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold tabular-nums min-w-[36px] text-center">
                        {item.portionMultiplier}×
                      </span>
                      <button
                        type="button"
                        onClick={() => updatePortion(idx, 0.25)}
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
                        aria-label="Increase portion"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>

            {/* Total Nutrition Card */}
            <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4">
              <div className="text-xs text-[#A1A1AA]">Meal Total</div>
              <div className="mt-2 grid grid-cols-4 gap-2 text-center tabular-nums">
                <div>
                  <div className="text-base font-bold text-[#F97316]">{Math.round(totals.calories)}</div>
                  <div className="text-[11px] text-[#A1A1AA]">kcal</div>
                </div>
                <div>
                  <div className="text-base font-bold text-[#22C55E]">{totals.protein.toFixed(1)}g</div>
                  <div className="text-[11px] text-[#A1A1AA]">Protein</div>
                </div>
                <div>
                  <div className="text-base font-bold text-white">{totals.carbs.toFixed(1)}g</div>
                  <div className="text-[11px] text-[#A1A1AA]">Carbs</div>
                </div>
                <div>
                  <div className="text-base font-bold text-white">{totals.fat.toFixed(1)}g</div>
                  <div className="text-[11px] text-[#A1A1AA]">Fat</div>
                </div>
              </div>
              {mealComment && (
                <p className="mt-3 pt-3 border-t border-[#222222] text-xs text-[#A1A1AA] leading-relaxed">
                  {mealComment}
                </p>
              )}
            </div>

            {/* Meal Selector + Add */}
            <div className="space-y-3 pb-4">
              <div className="grid grid-cols-4 gap-1.5">
                {(['breakfast', 'lunch', 'dinner', 'snacks'] as MealType[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMeal(m)}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold capitalize border ${
                      selectedMeal === m
                        ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                        : 'bg-[#0D0D0D] border-[#222222] text-[#A1A1AA]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddMeal}
                disabled={saving}
                className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>Add to {selectedMeal}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {pendingPerm && (
        <PermissionPromptCard
          permissionKey={pendingPerm.key}
          initialStatus={pendingPerm.status}
          onAllowed={() => {
            const key = pendingPerm.key;
            setPendingPerm(null);
            if (key === 'camera') {
              setCameraDeferred(false);
              cameraInputRef.current?.click();
            } else if (key === 'photos') {
              setPhotosDeferred(false);
              galleryInputRef.current?.click();
            }
          }}
          onNotNow={() => {
            const key = pendingPerm.key;
            setPendingPerm(null);
            if (key === 'camera') setCameraDeferred(true);
            if (key === 'photos') setPhotosDeferred(true);
          }}
        />
      )}
    </div>
  );
};
