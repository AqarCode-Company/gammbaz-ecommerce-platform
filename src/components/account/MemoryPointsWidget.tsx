import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Award, Check, Lock, ShoppingBag, Sparkles, Tag } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { signInWithGoogle } from '../../lib/firebase.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import type { OrderRecord } from '../../types/ecommerce.ts';
import { Button } from '../ui/index.ts';

interface MemoryPointsWidgetProps {
  orders: OrderRecord[];
}

export const MEMORY_POINTS_PER_EGP = 0.1; // 1 point per EGP 10 spent

export function calculateMemoryPoints(amountEgp: number): number {
  if (!Number.isFinite(amountEgp) || amountEgp <= 0) return 0;
  return Math.floor(amountEgp / 10);
}

interface LoyaltyTier {
  id: 'candlelight' | 'atelier_amber' | 'maison_collector';
  name: string;
  minPts: number;
  nextPts: number | null;
  nextName: string | null;
  perkSummary: string;
}

const LOYALTY_TIERS: LoyaltyTier[] = [
  {
    id: 'candlelight',
    name: 'Candlelight',
    minPts: 0,
    nextPts: 200,
    nextName: 'Atelier Amber',
    perkSummary: '1 Memory Point per EGP 10 spent · Milestone reward codes',
  },
  {
    id: 'atelier_amber',
    name: 'Atelier Amber',
    minPts: 200,
    nextPts: 500,
    nextName: 'Maison Collector',
    perkSummary: 'Priority seasonal batch access · Full milestone coupon suite',
  },
  {
    id: 'maison_collector',
    name: 'Maison Collector',
    minPts: 500,
    nextPts: null,
    nextName: null,
    perkSummary: 'Top tier member · Priority studio fulfillment across Egypt',
  },
];

function getTierForPoints(points: number): LoyaltyTier {
  if (points >= 500) return LOYALTY_TIERS[2];
  if (points >= 200) return LOYALTY_TIERS[1];
  return LOYALTY_TIERS[0];
}

export function MemoryPointsWidget({ orders }: MemoryPointsWidgetProps) {
  const authUser = useStore((s) => s.authUser);
  const cart = useStore((s) => s.cart);
  const appliedCouponCode = useStore((s) => s.appliedCouponCode);
  const setAppliedCouponCode = useStore((s) => s.setAppliedCouponCode);
  const { formatPrice } = useFormatPrice();

  const stats = useMemo(() => {
    const qualifying = orders.filter((o) => o.status !== 'cancelled');
    let confirmedPoints = 0;
    let pendingPoints = 0;

    for (const order of qualifying) {
      const pts = calculateMemoryPoints(order.totalEgp);
      if (order.status === 'pending') {
        pendingPoints += pts;
      } else {
        confirmedPoints += pts;
      }
    }

    const totalPoints = confirmedPoints + pendingPoints;
    const cartSubtotalEgp = cart.reduce(
      (sum, item) => sum + item.unitPriceEgp * item.quantity,
      0,
    );
    const cartPotentialPoints = calculateMemoryPoints(cartSubtotalEgp);

    return {
      qualifyingCount: qualifying.length,
      confirmedPoints,
      pendingPoints,
      totalPoints,
      cartPotentialPoints,
      recentLedger: orders.slice(0, 5),
    };
  }, [orders, cart]);

  const tier = getTierForPoints(stats.totalPoints);
  const progressPercent = useMemo(() => {
    if (tier.nextPts === null) return 100;
    const span = tier.nextPts - tier.minPts;
    const earnedInSpan = Math.max(0, stats.totalPoints - tier.minPts);
    return Math.min(100, Math.round((earnedInSpan / span) * 100));
  }, [stats.totalPoints, tier]);

  const pointsRemaining =
    tier.nextPts !== null ? Math.max(0, tier.nextPts - stats.totalPoints) : 0;

  const rewards = [
    {
      code: 'MEMORY10',
      unlockPts: 50,
      title: '10% Studio Privilege',
      requirement: `Min. order ${formatPrice(500)}`,
    },
    {
      code: 'CAIRO100',
      unlockPts: 150,
      title: `${formatPrice(100)} Off Candle Order`,
      requirement: `Min. order ${formatPrice(1200)}`,
    },
  ];

  const handleToggleReward = (code: string) => {
    if (appliedCouponCode === code) {
      setAppliedCouponCode(null);
    } else {
      setAppliedCouponCode(code);
    }
  };

  return (
    <section
      aria-labelledby="memory-points-heading"
      className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-7"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2 text-[#7A5C38] dark:text-[#C49A6C]">
            <Award className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span className="text-xs font-medium tracking-[0.18em] uppercase">
              GAMMBAZ Loyalty Program
            </span>
          </div>
          <h2
            id="memory-points-heading"
            className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]"
          >
            Memory Points
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Earn <strong className="font-medium text-[#141413] dark:text-[#F4F1EA]">1 Memory Point</strong> for every{' '}
            <span className="tabular-nums font-medium text-[#141413] dark:text-[#F4F1EA]">
              {formatPrice(10)}
            </span>{' '}
            spent across hand-poured candles and home fragrances.
          </p>
        </div>

        {/* Points Balance Display */}
        <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] px-5 py-4 flex items-center justify-between md:justify-end gap-6 shrink-0">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5A55] dark:text-[#ABA69D]">
              {authUser ? 'Current Balance' : 'Member Balance'}
            </p>
            <p className="font-display text-3xl sm:text-4xl text-[#141413] dark:text-[#F4F1EA] tabular-nums leading-tight mt-0.5">
              {authUser ? stats.totalPoints.toLocaleString() : '0'}{' '}
              <span className="text-sm font-sans font-medium text-[#7A5C38] dark:text-[#C49A6C]">
                pts
              </span>
            </p>
          </div>
          <div className="text-end border-s border-[#E4E2DC] dark:border-[#2D2B27] ps-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5A55] dark:text-[#ABA69D]">
              Tier Status
            </p>
            <p className="text-sm font-semibold text-[#7A5C38] dark:text-[#C49A6C] mt-1">
              {tier.name}
            </p>
          </div>
        </div>
      </div>

      {/* Signed-out Guest View */}
      {!authUser ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {LOYALTY_TIERS.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-4 space-y-1.5"
                >
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7A5C38] dark:text-[#C49A6C] tabular-nums">
                    {t.minPts === 0 ? 'Start Here' : `${t.minPts}+ pts`}
                  </p>
                  <p className="font-display text-lg text-[#141413] dark:text-[#F4F1EA]">
                    {t.name}
                  </p>
                  <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                    {t.perkSummary}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="primary" size="md" onClick={() => signInWithGoogle()}>
                Sign in with Google to Earn Points
              </Button>
              <Link
                to="/shop"
                className="text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA] underline underline-offset-4 hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors"
              >
                Browse Candles
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#7A5C38] dark:text-[#C49A6C]">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Your Shopping Bag Preview</span>
            </div>
            {stats.cartPotentialPoints > 0 ? (
              <>
                <p className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  +{stats.cartPotentialPoints} pts waiting
                </p>
                <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                  Sign in before checkout to credit these points from your current bag toward{' '}
                  <strong className="text-[#141413] dark:text-[#F4F1EA]">MEMORY10</strong> and{' '}
                  <strong className="text-[#141413] dark:text-[#F4F1EA]">CAIRO100</strong> perks.
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                  Every candle counts
                </p>
                <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                  For example, a single 300ml Gammbaz OG candle earns{' '}
                  <span className="font-medium text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                    +45 pts
                  </span>
                  —nearly unlocking your first 10% reward.
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Signed-in Member Dashboard */
        <div className="space-y-7">
          {/* Tier Progress Bar & Metrics */}
          <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#141413] dark:text-[#F4F1EA] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                {tier.perkSummary}
              </span>
              <span className="text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                {tier.nextPts !== null
                  ? `${pointsRemaining} pts to ${tier.nextName}`
                  : 'Highest Loyalty Tier Reached'}
              </span>
            </div>

            <div className="h-2 rounded-lg bg-[#E4E2DC] dark:bg-[#2D2B27] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-full bg-[#7A5C38] dark:bg-[#C49A6C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-lg bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">Verified Points</span>
                <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  {stats.confirmedPoints.toLocaleString()} pts
                </span>
              </div>
              <div className="rounded-lg bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">Pending Review</span>
                <span className="text-sm font-semibold text-[#7A5C38] dark:text-[#C49A6C] tabular-nums">
                  {stats.pendingPoints.toLocaleString()} pts
                </span>
              </div>
              <div className="rounded-lg bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                  Current Bag Bonus
                </span>
                <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  +{stats.cartPotentialPoints.toLocaleString()} pts
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Milestone Rewards */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#5C5A55] dark:text-[#ABA69D]">
                  Unlocked Privilege Codes
                </h3>
                <span className="text-xs text-[#8E8A82] tabular-nums">
                  {rewards.filter((r) => stats.totalPoints >= r.unlockPts).length} /{' '}
                  {rewards.length} unlocked
                </span>
              </div>

              <div className="space-y-3">
                {rewards.map((reward) => {
                  const unlocked = stats.totalPoints >= reward.unlockPts;
                  const isApplied = appliedCouponCode === reward.code;
                  const needed = Math.max(0, reward.unlockPts - stats.totalPoints);

                  return (
                    <div
                      key={reward.code}
                      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        unlocked
                          ? 'bg-[#F8F8F6] dark:bg-[#111110] border-[#7A5C38]/40 dark:border-[#C49A6C]/40'
                          : 'bg-[#F8F8F6]/60 dark:bg-[#111110]/60 border-[#E4E2DC] dark:border-[#2D2B27] opacity-85'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Tag className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C] shrink-0" />
                          <span className="font-mono text-xs font-semibold tracking-wider text-[#141413] dark:text-[#F4F1EA]">
                            {reward.code}
                          </span>
                          <span className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                            · {reward.unlockPts} pts
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#141413] dark:text-[#F4F1EA]">
                          {reward.title}
                        </p>
                        <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                          {reward.requirement}
                        </p>
                      </div>

                      {unlocked ? (
                        <Button
                          type="button"
                          variant={isApplied ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => handleToggleReward(reward.code)}
                          className="shrink-0"
                        >
                          {isApplied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Applied to Bag</span>
                            </>
                          ) : (
                            <span>Apply to Bag</span>
                          )}
                        </Button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs text-[#5C5A55] dark:text-[#ABA69D] shrink-0 tabular-nums">
                          <Lock className="w-3.5 h-3.5 text-[#8E8A82]" />
                          <span>{needed} pts needed</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Points Activity Ledger */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#5C5A55] dark:text-[#ABA69D]">
                  Points Activity
                </h3>
                <span className="text-xs text-[#8E8A82] tabular-nums">
                  {stats.qualifyingCount} qualifying order{stats.qualifyingCount === 1 ? '' : 's'}
                </span>
              </div>

              {stats.recentLedger.length === 0 ? (
                <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-6 text-center space-y-2">
                  <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
                    Your Memory Points ledger updates automatically as soon as you place an order.
                  </p>
                  <Link
                    to="/shop"
                    className="inline-block text-xs font-medium uppercase tracking-wider text-[#7A5C38] dark:text-[#C49A6C] underline underline-offset-4"
                  >
                    Shop Signature Soy Candles
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27]">
                  {stats.recentLedger.map((order) => {
                    const isCancelled = order.status === 'cancelled';
                    const pts = isCancelled ? 0 : calculateMemoryPoints(order.totalEgp);
                    return (
                      <li
                        key={order.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-mono font-semibold text-[#141413] dark:text-[#F4F1EA] truncate">
                            {order.orderNumber}
                          </p>
                          <p className="text-[#5C5A55] dark:text-[#ABA69D] capitalize">
                            {new Date(order.createdAtIso).toLocaleDateString()} · {order.status} ·{' '}
                            <span className="tabular-nums">{formatPrice(order.totalEgp)}</span>
                          </p>
                        </div>
                        <span
                          className={`font-semibold tabular-nums shrink-0 ${
                            isCancelled
                              ? 'text-[#8E8A82] line-through'
                              : order.status === 'pending'
                                ? 'text-[#7A5C38] dark:text-[#C49A6C]'
                                : 'text-[#141413] dark:text-[#F4F1EA]'
                          }`}
                        >
                          {isCancelled ? '0 pts' : `+${pts} pts`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
