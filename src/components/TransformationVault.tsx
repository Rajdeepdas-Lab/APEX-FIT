import React, { useEffect, useRef, useState } from 'react';
import { Camera, Lock, Trash2 } from 'lucide-react';
import { PrivateTransformationPhoto } from '../types/muscleDrive';
import {
  deletePrivatePhoto,
  loadPrivatePhotos,
  savePrivatePhoto,
} from '../utils/localVault';

interface TransformationVaultProps {
  uid: string;
}

export const TransformationVault: React.FC<TransformationVaultProps> = ({ uid }) => {
  const [day1Photo, setDay1Photo] = useState<PrivateTransformationPhoto | null>(null);
  const [currentPhoto, setCurrentPhoto] = useState<PrivateTransformationPhoto | null>(null);
  const [sliderPct, setSliderPct] = useState(50);
  const [error, setError] = useState<string | null>(null);
  const day1InputRef = useRef<HTMLInputElement>(null);
  const currentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadPrivatePhotos(uid).then((list) => {
      if (!active) return;
      setDay1Photo(list.find((p) => p.label === 'day1') || null);
      setCurrentPhoto(list.find((p) => p.label === 'current') || null);
    });
    return () => {
      active = false;
    };
  }, [uid]);

  const handleFileChange = (label: 'day1' | 'current', file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image under 6 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const saved = await savePrivatePhoto(uid, label, dataUrl);
      if (label === 'day1') setDay1Photo(saved);
      else setCurrentPhoto(saved);
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (label: 'day1' | 'current') => {
    await deletePrivatePhoto(uid, label);
    if (label === 'day1') setDay1Photo(null);
    else setCurrentPhoto(null);
  };

  return (
    <div className="rounded-[20px] bg-[#0F1114] border border-[#1F2937] p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#22C55E]" />
            <span>Private Transformation Vault</span>
          </h3>
          <p className="text-[11px] text-[#A1A1AA] mt-0.5">
            Stored only on this device. Never uploaded, shared, or visible to anyone else.
          </p>
        </div>
      </div>

      {/* Comparison Slider if both photos exist */}
      {day1Photo && currentPhoto && (
        <div className="space-y-2">
          <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-[#1F2937] select-none">
            <img
              src={currentPhoto.localDataUrl}
              alt="Current progress"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-y-0 left-0 overflow-hidden"
              style={{ width: `${sliderPct}%` }}
            >
              <img
                src={day1Photo.localDataUrl}
                alt="Day 1 baseline"
                className="w-full h-full object-cover"
                style={{ minWidth: '100%', width: '100vw', maxWidth: '400px' }}
              />
            </div>
            <div
              className="absolute inset-y-0 w-0.5 bg-[#22C55E]"
              style={{ left: `${sliderPct}%` }}
            />
            <span className="absolute top-2 left-2 text-[10px] font-bold bg-black/75 text-white px-2 py-0.5 rounded-lg">
              Day 1
            </span>
            <span className="absolute top-2 right-2 text-[10px] font-bold bg-black/75 text-[#22C55E] px-2 py-0.5 rounded-lg">
              Current
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={sliderPct}
            onChange={(e) => setSliderPct(Number(e.target.value))}
            aria-label="Compare Day 1 vs Current photo"
            className="w-full accent-[#22C55E]"
          />
        </div>
      )}

      {/* Upload slots */}
      <div className="grid grid-cols-2 gap-2.5">
        {(
          [
            { key: 'day1' as const, label: 'Day 1 Photo', photo: day1Photo, ref: day1InputRef },
            { key: 'current' as const, label: 'Current Photo', photo: currentPhoto, ref: currentInputRef },
          ]
        ).map((slot) => (
          <div
            key={slot.key}
            className="rounded-2xl bg-[#121417] border border-[#1F2937] p-2.5 space-y-2"
          >
            <input
              ref={slot.ref}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFileChange(slot.key, e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {slot.photo ? (
              <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black">
                <img
                  src={slot.photo.localDataUrl}
                  alt={slot.label}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleDelete(slot.key)}
                  aria-label={`Delete ${slot.label}`}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/80 text-red-400 flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => slot.ref.current?.click()}
                className="w-full aspect-[3/4] rounded-xl border border-dashed border-[#2A3240] flex flex-col items-center justify-center gap-1.5 text-[#A1A1AA] hover:text-white"
              >
                <Camera className="w-5 h-5 text-[#22C55E]" />
                <span className="text-[11px] font-semibold">Add photo</span>
              </button>
            )}
            <div className="flex items-center justify-between gap-1 px-0.5">
              <span className="text-[11px] font-bold text-white truncate">{slot.label}</span>
              <button
                type="button"
                onClick={() => slot.ref.current?.click()}
                className="text-[11px] font-semibold text-[#22C55E]"
              >
                {slot.photo ? 'Replace' : 'Upload'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
};
