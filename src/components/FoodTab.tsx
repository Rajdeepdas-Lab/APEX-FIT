import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Camera,
  MapPin,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
  PlusCircle,
  Loader2,
} from 'lucide-react';
import {
  FOOD_FILTER_CHIPS,
  FoodFilterChip,
  getFoodDisplayLines,
  getOfflineCachedFoods,
  matchesFoodChip,
  matchesFoodSearch,
} from '../data/foods';
import {
  CalculatedTargets,
  DailyLog,
  FoodItem,
  FoodNameDisplayMode,
  LoggedFoodEntry,
  MealType,
} from '../types';
import { ProgressRing } from './ProgressRing';
import { FoodScannerModal } from './FoodScannerModal';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { FoodAroundYouModal } from './FoodAroundYouModal';

interface FoodTabProps {
  todayLog: DailyLog;
  targets: CalculatedTargets;
  customFoods: FoodItem[];
  loading: boolean;
  foodNameDisplay?: FoodNameDisplayMode;
  onUpdateLog: (updated: DailyLog) => Promise<void>;
  onCreateCustomFood: (food: {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => Promise<FoodItem>;
}

const MEAL_SECTIONS: Array<{ id: MealType; label: string }> = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

export const FoodTab: React.FC<FoodTabProps> = ({
  todayLog,
  targets,
  customFoods,
  loading,
  foodNameDisplay = 'en',
  onUpdateLog,
  onCreateCustomFood,
}) => {
  const baseFoods = useMemo(() => getOfflineCachedFoods(), []);
  const allFoods = useMemo(() => [...customFoods, ...baseFoods], [customFoods, baseFoods]);

  const [search, setSearch] = useState('');
  const [selectedChip, setSelectedChip] = useState<FoodFilterChip>('All');
  const [detailFood, setDetailFood] = useState<FoodItem | null>(null);
  const [servings, setServings] = useState<number>(1);
  const [logMealTarget, setLogMealTarget] = useState<MealType>('lunch');
  const [showScanner, setShowScanner] = useState(false);
  const [showBarcode, setShowBarcode] = useState(false);
  const [showFoodAround, setShowFoodAround] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  });
  const [customError, setCustomError] = useState<string | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);

  const totals = useMemo(() => {
    return todayLog.meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayLog.meals]);

  const filteredFoods = useMemo(() => {
    const q = search.trim();
    return allFoods.filter((food) => {
      let chipMatch = true;
      if (selectedChip !== 'All') {
        if (matchesFoodChip(food, selectedChip)) {
          chipMatch = true;
        } else if (food.isCustom) {
          const text = `${food.englishName} ${food.category}`.toLowerCase();
          switch (selectedChip) {
            case 'Staples':
              chipMatch = /\b(rice|roti|ruti|chapati|oats|bread|paratha|poha|chire|muri|khichuri|noodle|pasta|dosa|idli|upma)\b/.test(text);
              break;
            case 'Dal':
              chipMatch = /\b(dal|lentil|chana|rajma|beans|sprout|chola|moong|masoor|toor|urad|soya)\b/.test(text);
              break;
            case 'Fish':
              chipMatch = /\b(fish|rui|katla|hilsa|ilish|prawn|shrimp|bhetki|tuna|salmon|mach|macher)\b/.test(text);
              break;
            case 'Meat and eggs':
              chipMatch = /\b(egg|dim|chicken|mutton|beef|pork|turkey|meat|omelette|kebab|tikka|protein)\b/.test(text);
              break;
            case 'Vegetables':
              chipMatch = /\b(veg|salad|sabji|spinach|palak|paneer|tofu|potato|aloo|brinjal|begun|gourd|cabbage|broccoli|bharta|curry)\b/.test(text);
              break;
            case 'Snacks':
              chipMatch = /\b(snack|bar|nuts|almond|peanut|biscuit|chip|roll|momo|samosa|singara|sandwich|toast|chop)\b/.test(text);
              break;
            case 'Sweets':
              chipMatch = /\b(sweet|dessert|cake|chocolate|cookie|payesh|kheer|mishti|rosogolla|sandesh|halwa|laddu|ice cream)\b/.test(text);
              break;
            case 'Drinks':
              chipMatch = /\b(drink|shake|smoothie|tea|chai|coffee|juice|lassi|milk|whey|water|buttermilk|ghol)\b/.test(text);
              break;
            default:
              chipMatch = true;
          }
        } else {
          chipMatch = false;
        }
      }
      if (!chipMatch) return false;
      if (!q) return true;
      return matchesFoodSearch(food, q);
    });
  }, [allFoods, search, selectedChip]);

  const openFoodDetail = (food: FoodItem, meal?: MealType) => {
    setDetailFood(food);
    setServings(1);
    if (meal) setLogMealTarget(meal);
  };

  const handleLogSelectedFood = async () => {
    if (!detailFood) return;
    const entry: LoggedFoodEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mealType: logMealTarget,
      foodId: detailFood.id,
      name: detailFood.englishName,
      bengaliName: '',
      servings,
      servingSize: Math.round(detailFood.servingSize * servings),
      servingUnit: detailFood.servingUnit,
      calories: Math.round(detailFood.calories * servings),
      protein: Math.round(detailFood.protein * servings * 10) / 10,
      carbs: Math.round(detailFood.carbs * servings * 10) / 10,
      fat: Math.round(detailFood.fat * servings * 10) / 10,
      fibre: Math.round(detailFood.fibre * servings * 10) / 10,
      source: detailFood.isCustom ? 'custom' : 'database',
    };
    await onUpdateLog({
      ...todayLog,
      meals: [...todayLog.meals, entry],
    });
    setDetailFood(null);
  };

  const handleDeleteLoggedEntry = async (entryId: string) => {
    await onUpdateLog({
      ...todayLog,
      meals: todayLog.meals.filter((m) => m.id !== entryId),
    });
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    if (!customForm.name.trim()) {
      setCustomError('Please enter a food name.');
      return;
    }
    const calories = Number(customForm.calories);
    const protein = Number(customForm.protein || 0);
    const carbs = Number(customForm.carbs || 0);
    const fat = Number(customForm.fat || 0);
    if (Number.isNaN(calories) || calories < 0) {
      setCustomError('Please enter valid calories.');
      return;
    }

    setSavingCustom(true);
    try {
      const created = await onCreateCustomFood({
        name: customForm.name.trim(),
        calories,
        protein: Math.max(0, protein),
        carbs: Math.max(0, carbs),
        fat: Math.max(0, fat),
      });
      setCustomForm({ name: '', calories: '', protein: '', carbs: '', fat: '' });
      setShowCustomModal(false);
      openFoodDetail(created);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Could not save custom food.');
    } finally {
      setSavingCustom(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22C55E]" />
        <p className="mt-3 text-sm text-[#A1A1AA]">Loading nutrition log...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header + Scan / Custom Buttons */}
      <div className="flex items-center justify-between gap-2 px-1">
        <h1 className="text-2xl font-bold text-white">Food & Nutrition</h1>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setShowScanner(true)}
          className="min-h-[48px] rounded-2xl bg-[#22C55E] text-black font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Camera className="w-4 h-4" />
          <span>Scan Food Photo</span>
        </button>
        <button
          type="button"
          onClick={() => setShowCustomModal(true)}
          className="min-h-[48px] rounded-2xl bg-[#0D0D0D] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <PlusCircle className="w-4 h-4 text-[#22C55E]" />
          <span>Add Custom Food</span>
        </button>
        <button
          type="button"
          onClick={() => setShowBarcode(true)}
          className="min-h-[44px] rounded-2xl bg-[#0D0D0D] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Barcode className="w-4 h-4 text-[#22C55E]" />
          <span>Scan Barcode</span>
        </button>
        <button
          type="button"
          onClick={() => setShowFoodAround(true)}
          className="min-h-[44px] rounded-2xl bg-[#0D0D0D] border border-[#222222] text-white font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <MapPin className="w-4 h-4 text-[#22C55E]" />
          <span>Food Around You</span>
        </button>
      </div>

      {/* Daily Macro Rings */}
      <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4 grid grid-cols-4 gap-2 text-center">
        <div className="flex flex-col items-center">
          <ProgressRing
            size={60}
            strokeWidth={5}
            progress={totals.calories / Math.max(1, targets.calories)}
            color="#F97316"
          >
            <span className="text-[11px] font-bold tabular-nums text-white">
              {Math.round(totals.calories)}
            </span>
          </ProgressRing>
          <span className="text-[10px] text-[#A1A1AA] mt-1 tabular-nums">
            / {targets.calories} kcal
          </span>
        </div>
        <div className="flex flex-col items-center">
          <ProgressRing
            size={60}
            strokeWidth={5}
            progress={totals.protein / Math.max(1, targets.proteinG)}
            color="#22C55E"
          >
            <span className="text-[11px] font-bold tabular-nums text-white">
              {Math.round(totals.protein)}g
            </span>
          </ProgressRing>
          <span className="text-[10px] text-[#A1A1AA] mt-1 tabular-nums">
            P / {targets.proteinG}g
          </span>
        </div>
        <div className="flex flex-col items-center">
          <ProgressRing
            size={60}
            strokeWidth={5}
            progress={totals.carbs / Math.max(1, targets.carbsG)}
            color="#38BDF8"
          >
            <span className="text-[11px] font-bold tabular-nums text-white">
              {Math.round(totals.carbs)}g
            </span>
          </ProgressRing>
          <span className="text-[10px] text-[#A1A1AA] mt-1 tabular-nums">
            C / {targets.carbsG}g
          </span>
        </div>
        <div className="flex flex-col items-center">
          <ProgressRing
            size={60}
            strokeWidth={5}
            progress={totals.fat / Math.max(1, targets.fatG)}
            color="#A855F7"
          >
            <span className="text-[11px] font-bold tabular-nums text-white">
              {Math.round(totals.fat)}g
            </span>
          </ProgressRing>
          <span className="text-[10px] text-[#A1A1AA] mt-1 tabular-nums">
            F / {targets.fatG}g
          </span>
        </div>
      </div>

      {/* Meal Log Sections */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-white px-1">Today&apos;s Meal Log</h2>
        {MEAL_SECTIONS.map((sec) => {
          const items = todayLog.meals.filter((m) => m.mealType === sec.id);
          const secCal = items.reduce((s, i) => s + i.calories, 0);
          return (
            <div
              key={sec.id}
              className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{sec.label}</h3>
                  <p className="text-xs text-[#A1A1AA] tabular-nums">
                    {items.length} {items.length === 1 ? 'item' : 'items'} · {secCal} kcal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLogMealTarget(sec.id);
                    document.getElementById('wb-food-search')?.focus();
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-[#161616] border border-[#222222] text-xs font-semibold text-[#22C55E]"
                >
                  + Add
                </button>
              </div>

              {items.length > 0 && (
                <div className="mt-3 pt-2 border-t border-[#222222] divide-y divide-[#222222]">
                  {items.map((entry) => {
                    const lines = getFoodDisplayLines(
                      entry.bengaliName,
                      entry.name,
                      foodNameDisplay
                    );
                    return (
                      <div
                        key={entry.id}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {lines.primary}
                          </div>
                          {lines.secondary && (
                            <div className="text-[11px] text-[#A1A1AA] truncate">
                              {lines.secondary}
                            </div>
                          )}
                          <div className="text-[11px] text-[#A1A1AA] tabular-nums mt-0.5">
                            {entry.servings}× ({entry.servingSize}
                            {entry.servingUnit}) · P {entry.protein}g · C {entry.carbs}g · F{' '}
                            {entry.fat}g
                          </div>
                        </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold tabular-nums text-[#F97316]">
                          {entry.calories} kcal
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteLoggedEntry(entry.id)}
                          className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-red-400"
                          aria-label="Remove logged food"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* West Bengal Food Database Search */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-white">West Bengal Food Guide</h2>
          <span className="text-xs text-[#A1A1AA] tabular-nums">{allFoods.length} foods</span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            id="wb-food-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search foods in English (e.g. Rice, Rui, Shukto)..."
            className="w-full min-h-[48px] rounded-2xl bg-[#0D0D0D] border border-[#222222] pl-11 pr-10 text-sm text-white placeholder-[#A1A1AA]/70 focus:outline-none focus:border-[#22C55E]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#A1A1AA]"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Interactive Filter Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FOOD_FILTER_CHIPS.map((chip) => {
            const active = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSelectedChip(chip)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#22C55E] border-[#22C55E] text-black'
                    : 'bg-[#0D0D0D] border-[#222222] text-[#A1A1AA]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {/* Food List */}
        {filteredFoods.length === 0 ? (
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] p-6 text-center">
            <p className="text-sm text-[#A1A1AA]">
              No matching foods found. Try another term or add it as a custom food.
            </p>
          </div>
        ) : (
          <div className="rounded-[20px] bg-[#0D0D0D] border border-[#222222] divide-y divide-[#222222]">
            {filteredFoods.map((food) => {
              const lines = getFoodDisplayLines(
                food.bengaliName,
                food.englishName,
                foodNameDisplay
              );
              return (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => openFoodDetail(food)}
                  className="w-full min-h-[64px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-[#161616] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{lines.primary}</div>
                    {lines.secondary && (
                      <div className="text-xs text-white/75 truncate">{lines.secondary}</div>
                    )}
                    <div className="text-xs text-[#A1A1AA] mt-0.5 truncate">
                      {food.category} · {food.servingSize}
                      {food.servingUnit} ({food.servingNote})
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-bold text-[#F97316]">{food.calories} kcal</div>
                    <div className="text-[11px] text-[#22C55E]">{food.protein}g protein</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Food Detail & Serving Adjustment Modal */}
      {detailFood && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-[#22C55E] font-medium">{detailFood.category}</div>
                {(() => {
                  const detailLines = getFoodDisplayLines(
                    detailFood.bengaliName,
                    detailFood.englishName,
                    foodNameDisplay
                  );
                  return (
                    <>
                      <h3 className="text-lg font-bold text-white mt-0.5">
                        {detailLines.primary}
                      </h3>
                      {detailLines.secondary && (
                        <div className="text-xs text-white/80 mt-0.5">{detailLines.secondary}</div>
                      )}
                    </>
                  );
                })()}
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Base serving: {detailFood.servingSize}
                  {detailFood.servingUnit} · {detailFood.servingNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailFood(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
                aria-label="Close food details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Servings Stepper */}
            <div className="rounded-2xl bg-[#161616] border border-[#222222] p-3.5 flex items-center justify-between">
              <div>
                <div className="text-xs text-[#A1A1AA]">Servings</div>
                <div className="text-sm font-bold tabular-nums text-white">
                  {servings}× ({Math.round(detailFood.servingSize * servings)}
                  {detailFood.servingUnit})
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.max(0.25, Number((s - 0.25).toFixed(2))))}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center"
                  aria-label="Decrease servings"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setServings((s) => Math.min(10, Number((s + 0.25).toFixed(2))))}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#0D0D0D] border border-[#222222] flex items-center justify-center"
                  aria-label="Increase servings"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scaled Macros */}
            <div className="grid grid-cols-5 gap-2 text-center rounded-2xl bg-[#161616] border border-[#222222] p-3 tabular-nums">
              <div>
                <div className="text-sm font-bold text-[#F97316]">
                  {Math.round(detailFood.calories * servings)}
                </div>
                <div className="text-[10px] text-[#A1A1AA]">kcal</div>
              </div>
              <div>
                <div className="text-sm font-bold text-[#22C55E]">
                  {(detailFood.protein * servings).toFixed(1)}g
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Protein</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {(detailFood.carbs * servings).toFixed(1)}g
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Carbs</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {(detailFood.fat * servings).toFixed(1)}g
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Fat</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  {(detailFood.fibre * servings).toFixed(1)}g
                </div>
                <div className="text-[10px] text-[#A1A1AA]">Fibre</div>
              </div>
            </div>

            {/* Meal Selector */}
            <div className="grid grid-cols-4 gap-1.5">
              {MEAL_SECTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLogMealTarget(m.id)}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold border ${
                    logMealTarget === m.id
                      ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                      : 'bg-[#161616] border-[#222222] text-[#A1A1AA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleLogSelectedFood}
              className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm active:scale-[0.98] transition-transform"
            >
              Add to {logMealTarget}
            </button>
          </div>
        </div>
      )}

      {/* Custom Food Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleCreateCustom}
            className="w-full max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#0D0D0D] border border-[#222222] p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Add Custom Food</h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#161616] border border-[#222222] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {customError && (
              <p className="text-xs text-red-400">{customError}</p>
            )}

            <input
              type="text"
              required
              placeholder="Food name (e.g. Homemade paneer bowl)"
              value={customForm.name}
              onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
              className="w-full min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-sm text-white focus:outline-none focus:border-[#22C55E]"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                required
                min={0}
                placeholder="Calories (kcal)"
                value={customForm.calories}
                onChange={(e) => setCustomForm({ ...customForm, calories: e.target.value })}
                className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              />
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder="Protein (g)"
                value={customForm.protein}
                onChange={(e) => setCustomForm({ ...customForm, protein: e.target.value })}
                className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              />
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder="Carbs (g)"
                value={customForm.carbs}
                onChange={(e) => setCustomForm({ ...customForm, carbs: e.target.value })}
                className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              />
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder="Fat (g)"
                value={customForm.fat}
                onChange={(e) => setCustomForm({ ...customForm, fat: e.target.value })}
                className="min-h-[48px] rounded-2xl bg-[#161616] border border-[#222222] px-4 text-sm text-white focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            <button
              type="submit"
              disabled={savingCustom}
              className="w-full min-h-[52px] rounded-2xl bg-[#22C55E] text-black font-bold text-sm flex items-center justify-center gap-2"
            >
              {savingCustom && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Food</span>
            </button>
          </form>
        </div>
      )}

      {/* AI Photo Scanner Modal */}
      {showScanner && (
        <FoodScannerModal
          targets={targets}
          consumedCalories={Math.round(totals.calories)}
          initialMeal={logMealTarget}
          foodNameDisplay={foodNameDisplay}
          onClose={() => setShowScanner(false)}
          onAddEntries={async (entries) => {
            await onUpdateLog({
              ...todayLog,
              meals: [...todayLog.meals, ...entries],
            });
          }}
        />
      )}

      {/* Barcode Scanner Modal */}
      {showBarcode && (
        <BarcodeScannerModal
          onClose={() => setShowBarcode(false)}
          onSelectFood={(food) => {
            setShowBarcode(false);
            openFoodDetail(food);
          }}
        />
      )}

      {/* Food Around You Modal */}
      {showFoodAround && (
        <FoodAroundYouModal onClose={() => setShowFoodAround(false)} />
      )}
    </div>
  );
};
