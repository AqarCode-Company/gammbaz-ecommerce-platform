import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Flame, Maximize2, Sparkles } from 'lucide-react';
import type { Product, ScentFamily } from '../../types/ecommerce.ts';
import { useFormatPrice } from '../../lib/currency.ts';

interface BurnAndRoomCalculatorProps {
  product: Product;
  currentQty: number;
  onApplyQty: (qty: number) => void;
}

function parseBurnRangeHours(burnTime: string): { minHours: number; maxHours: number } {
  const matches = burnTime.match(/\d+(\.\d+)?/g);
  if (!matches || matches.length === 0) {
    return { minHours: 45, maxHours: 55 };
  }
  const nums = matches.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 1) {
    return { minHours: nums[0], maxHours: nums[0] };
  }
  const minHours = Math.min(nums[0], nums[1]);
  const maxHours = Math.max(nums[0], nums[1]);
  return { minHours, maxHours };
}

function parseVolumeMl(volume: string): number {
  const match = volume.match(/\d+(\.\d+)?/);
  const parsed = match ? Number(match[0]) : 300;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 300;
}

const SCENT_THROW_MULTIPLIER: Record<ScentFamily, number> = {
  'Warm & Spicy': 1.15,
  Woody: 1.12,
  'Sweet & Gourmand': 1.08,
  Fruity: 1.04,
  Floral: 0.98,
  Fresh: 0.95,
};

const ROOM_PRESETS = [
  { label: 'Bedroom', area: 15 },
  { label: 'Living Room', area: 28 },
  { label: 'Open Loft', area: 46 },
] as const;

export function BurnAndRoomCalculator({
  product,
  currentQty,
  onApplyQty,
}: BurnAndRoomCalculatorProps) {
  const { formatPrice } = useFormatPrice();

  const [hoursPerSession, setHoursPerSession] = useState(2.5);
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [roomAreaSqm, setRoomAreaSqm] = useState(24);
  const [candleCount, setCandleCount] = useState(1);

  const unitPrice =
    product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
      ? product.salePriceEgp
      : product.priceEgp;

  const isSoldOut = product.availability === 'sold_out' || product.stock <= 0;

  const stats = useMemo(() => {
    const { minHours, maxHours } = parseBurnRangeHours(product.burnTime);
    const volumeMl = parseVolumeMl(product.volume);
    const throwMultiplier = SCENT_THROW_MULTIPLIER[product.scentFamily] ?? 1;

    // Base optimal solo coverage for natural soy wax vessels (~26 m² per 300ml)
    const maxCoveragePerCandle = Math.round((volumeMl / 300) * 28 * throwMultiplier);
    const minCoveragePerCandle = Math.round(maxCoveragePerCandle * 0.62);

    const totalMinHours = minHours * candleCount;
    const totalMaxHours = maxHours * candleCount;
    const avgTotalHours = (totalMinHours + totalMaxHours) / 2;

    const weeklyBurnHours = hoursPerSession * daysPerWeek;
    const minSessions = Math.max(1, Math.round(totalMinHours / hoursPerSession));
    const maxSessions = Math.max(1, Math.round(totalMaxHours / hoursPerSession));

    const minWeeks = totalMinHours / weeklyBurnHours;
    const maxWeeks = totalMaxHours / weeklyBurnHours;

    const recommendedCandles = Math.max(1, Math.min(4, Math.ceil(roomAreaSqm / maxCoveragePerCandle)));
    const combinedCapacity = maxCoveragePerCandle * candleCount;
    const coverageRatio = Math.min(1, combinedCapacity / Math.max(10, roomAreaSqm));
    const coveragePct = Math.round(coverageRatio * 100);

    let throwRating = 'Balanced Studio Throw';
    let throwAdvice = `Ideal match for a ${roomAreaSqm} m² room with ${candleCount} vessel${candleCount > 1 ? 's' : ''}.`;

    if (roomAreaSqm <= minCoveragePerCandle * candleCount) {
      throwRating = 'Rich & Enveloping';
      throwAdvice = `Strong fragrance saturation—burns of 2 to 3 hours will comfortably fill ${roomAreaSqm} m².`;
    } else if (roomAreaSqm > combinedCapacity) {
      throwRating = 'Subtle Ambient Whisper';
      throwAdvice = `For fuller projection across ${roomAreaSqm} m², consider lighting ${recommendedCandles} candles spaced apart.`;
    }

    const costPerHourEgp = avgTotalHours > 0 ? (unitPrice * candleCount) / avgTotalHours : 0;

    let careTip = 'Trim cotton wick to 1/4 inch before lighting for clean soy burn.';
    if (hoursPerSession < 1.5) {
      careTip = 'Burn for at least 2 hours on first light so the wax pool reaches jar edges.';
    } else if (hoursPerSession > 4) {
      careTip = 'Extinguishing around 4 hours protects fragrance notes and extends total lifespan.';
    }

    return {
      minHours,
      maxHours,
      totalMinHours,
      totalMaxHours,
      minSessions,
      maxSessions,
      minWeeks,
      maxWeeks,
      maxCoveragePerCandle,
      recommendedCandles,
      coveragePct,
      throwRating,
      throwAdvice,
      costPerHourEgp,
      careTip,
    };
  }, [product, hoursPerSession, daysPerWeek, roomAreaSqm, candleCount, unitPrice]);

  return (
    <section
      aria-labelledby="burn-room-calculator-heading"
      className="pt-12 border-t border-[#E4E2DC] dark:border-[#2D2B27]"
    >
      <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
              Studio Burn &amp; Space Planner
            </p>
            <h2
              id="burn-room-calculator-heading"
              className="font-display text-2xl sm:text-3xl text-[#141413] dark:text-[#F4F1EA]"
            >
              Burn-Time &amp; Room-Size Calculator
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5A55] dark:text-[#ABA69D]">
              Tailored for {product.name} ({product.volume} · {product.burnTime} · {product.scentFamily} profile).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-end">
            <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">Vessels lit:</span>
            <div className="inline-flex rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] p-0.5">
              {[1, 2, 3].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setCandleCount(count)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    candleCount === count
                      ? 'bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413]'
                      : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {count}×
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-6 space-y-6">
            {/* Hours per evening */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <label
                  htmlFor="calc-hours-session"
                  className="font-medium text-[#141413] dark:text-[#F4F1EA] inline-flex items-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                  <span>Burn Duration per Session</span>
                </label>
                <span className="font-semibold tabular-nums text-[#7A5C38] dark:text-[#C49A6C]">
                  {hoursPerSession} hrs
                </span>
              </div>
              <input
                id="calc-hours-session"
                type="range"
                min={1}
                max={6}
                step={0.5}
                value={hoursPerSession}
                onChange={(e) => setHoursPerSession(Number(e.target.value))}
                className="w-full accent-[#7A5C38] dark:accent-[#C49A6C] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#8E8A82] tabular-nums">
                <span>1 hr</span>
                <span>Recommended: 2–4 hrs</span>
                <span>6 hrs</span>
              </div>
            </div>

            {/* Days per week */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[#141413] dark:text-[#F4F1EA] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                  <span>Evenings Lit per Week</span>
                </span>
                <span className="font-semibold tabular-nums text-[#7A5C38] dark:text-[#C49A6C]">
                  {daysPerWeek} day{daysPerWeek > 1 ? 's' : ''} / wk
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setDaysPerWeek(day)}
                    className={`py-2 rounded-xl text-xs font-medium tabular-nums border transition-colors cursor-pointer ${
                      daysPerWeek === day
                        ? 'border-[#7A5C38] dark:border-[#C49A6C] bg-[#7A5C38] dark:bg-[#C49A6C] text-white dark:text-[#141413]'
                        : 'border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Room size */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <label
                  htmlFor="calc-room-area"
                  className="font-medium text-[#141413] dark:text-[#F4F1EA] inline-flex items-center gap-1.5"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                  <span>Room Size</span>
                </label>
                <span className="font-semibold tabular-nums text-[#7A5C38] dark:text-[#C49A6C]">
                  {roomAreaSqm} m² ({Math.round(roomAreaSqm * 10.764)} sq ft)
                </span>
              </div>
              <input
                id="calc-room-area"
                type="range"
                min={10}
                max={65}
                step={1}
                value={roomAreaSqm}
                onChange={(e) => setRoomAreaSqm(Number(e.target.value))}
                className="w-full accent-[#7A5C38] dark:accent-[#C49A6C] cursor-pointer"
              />
              <div className="flex flex-wrap gap-2 pt-0.5">
                {ROOM_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setRoomAreaSqm(preset.area)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      roomAreaSqm === preset.area
                        ? 'border-[#7A5C38] dark:border-[#C49A6C] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA]'
                        : 'border-[#E4E2DC] dark:border-[#2D2B27] text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {preset.label} ({preset.area} m²)
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Calculated Summary Panel */}
          <div className="lg:col-span-6 rounded-2xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] p-4 space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#8E8A82]">
                  Estimated Lifespan
                </p>
                <p className="font-display text-2xl sm:text-3xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  {stats.minWeeks.toFixed(1)}–{stats.maxWeeks.toFixed(1)} wks
                </p>
                <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                  {stats.minSessions}–{stats.maxSessions} sessions ({stats.totalMinHours}–{stats.totalMaxHours} hrs)
                </p>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] p-4 space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-[#8E8A82]">
                  Value per Hour
                </p>
                <p className="font-display text-2xl sm:text-3xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  {formatPrice(stats.costPerHourEgp)}
                </p>
                <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                  Per burn hour ({candleCount}× {product.volume})
                </p>
              </div>
            </div>

            {/* Room Throw Meter */}
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#141413] dark:text-[#F4F1EA] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                  <span>{stats.throwRating}</span>
                </span>
                <span className="text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                  Suggested: {stats.recommendedCandles} vessel{stats.recommendedCandles > 1 ? 's' : ''}
                </span>
              </div>

              <div className="h-2 rounded-full bg-[#E4E2DC] dark:bg-[#2D2B27] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${stats.coveragePct}%` }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-[#7A5C38] dark:bg-[#C49A6C]"
                />
              </div>

              <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                {stats.throwAdvice}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] max-w-sm">
                {stats.careTip}
              </p>

              {!isSoldOut &&
                stats.recommendedCandles <= product.stock &&
                stats.recommendedCandles !== currentQty && (
                  <button
                    type="button"
                    onClick={() => {
                      setCandleCount(Math.min(3, stats.recommendedCandles));
                      onApplyQty(stats.recommendedCandles);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[#141413] dark:border-[#F4F1EA] text-[11px] font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA] hover:bg-[#141413] hover:text-white dark:hover:bg-[#F4F1EA] dark:hover:text-[#141413] transition-colors shrink-0 cursor-pointer"
                  >
                    Set Quantity to {stats.recommendedCandles}
                  </button>
                )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
