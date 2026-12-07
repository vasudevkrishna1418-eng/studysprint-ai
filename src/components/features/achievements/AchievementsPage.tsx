import { CheckCircle2, Flame, Lock, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { formatDisplayDate } from '../../../lib/dateUtils';
import { LEVEL_THRESHOLDS, XP_REWARD_VALUES } from '../../../lib/gamification';
import type { AchievementBadge, BadgeId, LevelInfo, PageId, XpTransaction } from '../../../types/study';

interface AchievementsPageProps {
  levelInfo: LevelInfo;
  badges: AchievementBadge[];
  earnedBadgesCount: number;
  streak: { currentStreak: number; longestStreak: number; studiedToday: boolean };
  xpTransactions: XpTransaction[];
  onNavigate: (page: PageId) => void;
}

const ACCENT_CLASSES: Record<
  AchievementBadge['accent'],
  { border: string; bg: string; text: string; bar: string }
> = {
  violet: {
    border: 'border-violet-500/45',
    bg: 'bg-violet-500/12',
    text: 'text-violet-300',
    bar: 'bg-violet-500',
  },
  cyan: {
    border: 'border-cyan-500/45',
    bg: 'bg-cyan-500/12',
    text: 'text-cyan-300',
    bar: 'bg-cyan-400',
  },
  emerald: {
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-500/12',
    text: 'text-emerald-300',
    bar: 'bg-emerald-400',
  },
  amber: {
    border: 'border-amber-500/45',
    bg: 'bg-amber-500/12',
    text: 'text-amber-300',
    bar: 'bg-amber-400',
  },
  rose: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-500/12',
    text: 'text-rose-300',
    bar: 'bg-rose-400',
  },
  indigo: {
    border: 'border-indigo-500/45',
    bg: 'bg-indigo-500/12',
    text: 'text-indigo-300',
    bar: 'bg-indigo-400',
  },
  teal: {
    border: 'border-teal-500/45',
    bg: 'bg-teal-500/12',
    text: 'text-teal-300',
    bar: 'bg-teal-400',
  },
};

function BadgeEmblem({ id, earned }: { id: BadgeId; earned: boolean }) {
  const opacity = earned ? 'opacity-100' : 'opacity-45 grayscale';
  switch (id) {
    case 'first_step':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <path d="M24 12l3.8 7.6 8.4 1.2-6.1 5.9 1.4 8.4L24 31.1l-7.5 4 1.4-8.4-6.1-5.9 8.4-1.2L24 12z" fill="currentColor" />
        </svg>
      );
    case 'study_explorer':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="24" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M29 19l-3.2 7.8L18 30l3.2-7.8L29 19z" fill="currentColor" />
        </svg>
      );
    case 'consistency_starter':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <rect x="6" y="8" width="36" height="32" rx="8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <path d="M15 24l6 6 12-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'weekly_champion':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <path d="M14 12h20v10c0 6-4.5 10.5-10 10.5S14 28 14 22V12z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
          <path d="M14 15H9c0 5 2 8 5 8m20-8h5c0 5-2 8-5 8M24 32.5V38m-6 2h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'revision_master':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="24" r="11" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="24" r="4" fill="currentColor" />
        </svg>
      );
    case 'seven_day_streak':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <path d="M25 7c2 6 8 9 8 17a11 11 0 11-22 0c0-5 3-9 6-12 0 4 2 6 4 6-1-4 1-8 4-11z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <text x="24" y="31" textAnchor="middle" fontSize="11" fontWeight="bold" fill="currentColor">7</text>
        </svg>
      );
    case 'focus_master':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacity}`} aria-hidden="true">
          <circle cx="24" cy="26" r="16" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <path d="M20 8h8m-4 10v8l6 4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function AchievementsPage({
  levelInfo,
  badges,
  earnedBadgesCount,
  streak,
  xpTransactions,
  onNavigate,
}: AchievementsPageProps) {
  const recentTx = [...xpTransactions].reverse().slice(0, 15);
  const levelSpan = Math.max(1, levelInfo.nextLevelXp - levelInfo.currentLevelMinXp);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white text-balance">
          Achievements &amp; StudySprint XP
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Earn verifiable XP and badges from real study sessions, weekly goals, streaks, and completed revision priorities.
        </p>
      </div>

      {/* Student Profile & Level Progress Card */}
      <section
        aria-labelledby="profile-xp-heading"
        className="rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {/* Custom Student Emblem SVG */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600/30 to-cyan-500/20 border border-violet-500/40 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 48 48" className="w-10 h-10 text-cyan-300" aria-hidden="true">
                <circle cx="24" cy="17" r="7" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" />
                <path d="M11 39c0-7 5.8-11 13-11s13 4 13 11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M14 13l10-5 10 5-10 4-10-4z" fill="currentColor" />
              </svg>
            </div>

            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-wider text-cyan-300">
                Scholar Profile · Level {levelInfo.level}
              </p>
              <h2 id="profile-xp-heading" className="text-xl sm:text-2xl font-semibold text-white">
                {levelInfo.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono-tabular">
                <span className="text-white font-semibold">{levelInfo.totalXp} Total XP</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>{streak.currentStreak}-day streak</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-violet-300" />
                  <span>
                    {earnedBadgesCount} / {badges.length} Badges
                  </span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('logger')}
            className="self-start md:self-auto px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap"
          >
            Log Session (+10 XP)
          </button>
        </div>

        {/* XP Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300 font-mono-tabular">
              Level {levelInfo.level} Progress ({levelInfo.xpIntoLevel} / {levelSpan} XP in tier)
            </span>
            <span className="text-cyan-300 font-mono-tabular">
              {levelInfo.xpNeededForNextLevel} XP to Level {levelInfo.level + 1}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={levelInfo.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Level XP progress"
            className="w-full h-3 rounded-full bg-slate-800 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-400 transition-all duration-300"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Progressive Level Ladder */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-2">
          {LEVEL_THRESHOLDS.map((tier) => {
            const reached = levelInfo.level >= tier.level;
            const current = levelInfo.level === tier.level;
            return (
              <div
                key={tier.level}
                className={`p-2.5 rounded-lg border text-xs ${
                  current
                    ? 'bg-violet-600/20 border-violet-500/50 text-white'
                    : reached
                      ? 'bg-[#070B14] border-emerald-500/30 text-slate-200'
                      : 'bg-[#070B14] border-slate-800/70 text-slate-500'
                }`}
              >
                <p className="font-mono-tabular font-semibold">Lv.{tier.level}</p>
                <p className="truncate font-medium mt-0.5">{tier.title}</p>
                <p className="font-mono-tabular text-[10px] opacity-80 mt-0.5">{tier.minXp}+ XP</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 Achievement Badges Grid */}
      <section aria-labelledby="badges-grid-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="badges-grid-heading" className="text-lg font-semibold text-white">
            Achievement Badges ({earnedBadgesCount} / {badges.length})
          </h2>
          <span className="text-xs text-slate-400">
            Verified against real saved study records
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {badges.map((badge) => {
            const accent = ACCENT_CLASSES[badge.accent];
            const pct = Math.min(
              100,
              Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100)
            );
            return (
              <article
                key={badge.id}
                className={`rounded-xl bg-[#0E1525] border p-5 space-y-4 transition-colors ${
                  badge.earned ? accent.border : 'border-slate-800/80'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl border shrink-0 ${
                      badge.earned
                        ? `${accent.bg} ${accent.border} ${accent.text}`
                        : 'bg-[#070B14] border-slate-800 text-slate-500'
                    }`}
                  >
                    <BadgeEmblem id={badge.id} earned={badge.earned} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold tracking-wide text-white truncate">
                        {badge.title}
                      </h3>
                      {badge.earned ? (
                        <CheckCircle2 className={`w-4 h-4 shrink-0 ${accent.text}`} />
                      ) : (
                        <Lock className="w-4 h-4 shrink-0 text-slate-500" />
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {badge.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-mono-tabular">
                    <span className={badge.earned ? accent.text : 'text-slate-400'}>
                      {badge.earned && badge.unlockedAt
                        ? `Unlocked ${formatDisplayDate(badge.unlockedAt)}`
                        : 'Locked'}
                    </span>
                    <span className="text-slate-300">{badge.progressText}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${badge.earned ? accent.bar : 'bg-slate-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* XP Rules + Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="xp-rules-heading"
          className="lg:col-span-5 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h2 id="xp-rules-heading" className="text-base font-semibold text-white">
              XP Rules &amp; Anti-Abuse Guardrails
            </h2>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            <li className="flex justify-between gap-2">
              <span>Valid study session completed</span>
              <span className="font-mono-tabular text-cyan-300">+{XP_REWARD_VALUES.session_complete} XP</span>
            </li>
            <li className="flex justify-between gap-2">
              <span>First session logged bonus</span>
              <span className="font-mono-tabular text-cyan-300">+{XP_REWARD_VALUES.first_session_bonus} XP</span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Completed revision recommendation</span>
              <span className="font-mono-tabular text-cyan-300">+{XP_REWARD_VALUES.recommendation_complete} XP</span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Study 3 distinct days in a week</span>
              <span className="font-mono-tabular text-cyan-300">+{XP_REWARD_VALUES.three_days_week} XP</span>
            </li>
            <li className="flex justify-between gap-2">
              <span>7-day study streak milestone</span>
              <span className="font-mono-tabular text-cyan-300">+{XP_REWARD_VALUES.seven_day_streak} XP</span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Reach weekly study-hour goal</span>
              <span className="font-mono-tabular text-cyan-300">+{XP_REWARD_VALUES.weekly_goal_reached} XP</span>
            </li>
          </ul>

          <p className="pt-3 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
            Fair-play verification: Navigating pages never awards XP, editing an existing session never mints duplicate session XP, deleting sessions reverses eligible rewards, and deleting &amp; re-creating identical session fingerprints will not re-award session XP.
          </p>
        </section>

        <section
          aria-labelledby="xp-ledger-heading"
          className="lg:col-span-7 rounded-xl bg-[#0E1525] border border-slate-800/80 p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h2 id="xp-ledger-heading" className="text-base font-semibold text-white">
                XP Activity Ledger
              </h2>
            </div>
            <span className="text-xs font-mono-tabular text-slate-400">
              {xpTransactions.filter((t) => t.active).length} active rewards
            </span>
          </div>

          {recentTx.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
              No XP transactions yet. Log your first study session to earn +10 XP plus the +20 XP First Session Bonus.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-80 overflow-y-auto pr-1">
              {recentTx.map((tx) => (
                <div
                  key={tx.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <p
                      className={`font-medium truncate ${
                        tx.active ? 'text-white' : 'text-slate-500 line-through'
                      }`}
                    >
                      {tx.description}
                    </p>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {formatDisplayDate(tx.date)}
                      {!tx.active ? ' · Reversed on deletion' : ''}
                    </p>
                  </div>
                  <span
                    className={`font-mono-tabular font-semibold shrink-0 ${
                      tx.active ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {tx.active ? `+${tx.amount} XP` : `${tx.amount} XP (revoked)`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
