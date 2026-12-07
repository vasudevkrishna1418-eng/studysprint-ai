import { useEffect } from 'react';
import { Award, Sparkles, TrendingUp, X } from 'lucide-react';
import type { GamificationNotification } from '../../types/study';

interface GamificationToastProps {
  notification: GamificationNotification | null;
  onDismiss: () => void;
  onOpenAchievements?: () => void;
}

export function GamificationToast({
  notification,
  onDismiss,
  onOpenAchievements,
}: GamificationToastProps) {
  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 sm:top-20 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-xl bg-[#0E1525]/95 backdrop-blur-md border border-violet-500/45 shadow-2xl p-4 transition-all"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-violet-600/20 border border-violet-500/40 text-violet-300 shrink-0">
          {notification.unlockedBadges.length > 0 ? (
            <Award className="w-4 h-4 text-amber-300" />
          ) : notification.leveledUpTo ? (
            <TrendingUp className="w-4 h-4 text-cyan-300" />
          ) : (
            <Sparkles className="w-4 h-4 text-violet-300" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300 font-mono-tabular">
              {notification.xpGained > 0 ? `+${notification.xpGained} XP Earned` : 'Milestone Update'}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="p-1 -mr-1 -mt-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {notification.leveledUpTo && (
            <p className="mt-1 text-sm font-semibold text-white">
              Level {notification.leveledUpTo.level}: {notification.leveledUpTo.title}
            </p>
          )}

          {notification.unlockedBadges.length > 0 && (
            <p className="mt-1 text-xs font-medium text-amber-200">
              Badge unlocked: {notification.unlockedBadges.map((b) => b.title).join(', ')}
            </p>
          )}

          <p className="mt-1 text-xs text-slate-300 leading-relaxed">
            {notification.summary}
          </p>

          {onOpenAchievements && (
            <button
              type="button"
              onClick={() => {
                onOpenAchievements();
                onDismiss();
              }}
              className="mt-2 text-xs font-medium text-violet-300 hover:text-white transition-colors"
            >
              View Achievements →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
