import React, { useEffect, useState } from 'react';
import { ExternalLink, MapPin, Search, X } from 'lucide-react';

interface FoodAroundYouModalProps {
  onClose: () => void;
}

const QUICK_ITEMS = [
  'Peanut butter',
  'Eggs',
  'Oats',
  'Paneer',
  'Chicken breast',
  'Chhana',
  'Banana',
  'Curd',
];

export const FoodAroundYouModal: React.FC<FoodAroundYouModalProps> = ({ onClose }) => {
  const [query, setQuery] = useState('Eggs');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { timeout: 6000, maximumAge: 120000 }
    );
  }, []);

  const safeQuery = (query.trim() || 'healthy grocery store').slice(0, 80);
  const mapsUrl = coords
    ? `https://www.google.com/maps/search/${encodeURIComponent(safeQuery)}/@${coords.lat},${coords.lng},14z`
    : `https://www.google.com/maps/search/${encodeURIComponent(`${safeQuery} near me`)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Food around you"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0F1114] border border-[#1F2937] p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
              <MapPin className="w-3.5 h-3.5" />
              <span>Food Around You</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">Find Groceries Nearby</h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              {locating
                ? 'Checking your current location...'
                : coords
                  ? 'Location detected for nearby store search.'
                  : 'Opens Google Maps search near your area.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close food around you"
            className="w-9 h-9 rounded-xl bg-[#121417] border border-[#1F2937] flex items-center justify-center text-[#A1A1AA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. peanut butter, eggs, oats, paneer..."
            className="w-full min-h-[46px] rounded-xl bg-[#121417] border border-[#1F2937] pl-10 pr-3 text-sm text-white focus:outline-none focus:border-[#22C55E]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_ITEMS.map((item) => {
            const active = query.trim().toLowerCase() === item.toLowerCase();
            return (
              <button
                key={item}
                type="button"
                onClick={() => setQuery(item)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#22C55E] border-[#22C55E] text-black'
                    : 'bg-[#121417] border-[#1F2937] text-[#A1A1AA]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <span>Search &ldquo;{safeQuery}&rdquo; on Google Maps</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};
