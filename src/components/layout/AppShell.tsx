import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpenCheck,
  History,
  LayoutDashboard,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Radar,
  Settings,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { formatDisplayDate } from '../../lib/dateUtils';
import type { DataOrigin, LevelInfo, PageId } from '../../types/study';

interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Command Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'logger', label: 'Study Logger', shortLabel: 'Log', icon: PlusCircle },
  { id: 'subjects', label: 'Subjects', shortLabel: 'Subjects', icon: BookMarked },
  { id: 'history', label: 'Study History', shortLabel: 'History', icon: History },
  { id: 'analytics', label: 'Learning Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'radar', label: 'Revision Radar', shortLabel: 'Radar', icon: Radar },
  { id: 'coach', label: 'Study Coach', shortLabel: 'Coach', icon: BookOpenCheck },
  { id: 'timer', label: 'Focus Timer', shortLabel: 'Timer', icon: Timer },
  { id: 'goals', label: 'Weekly Goals', shortLabel: 'Goals', icon: Target },
  { id: 'achievements', label: 'Achievements', shortLabel: 'Badges', icon: Trophy },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_IDS: PageId[] = ['dashboard', 'logger', 'history', 'analytics'];
const MOBILE_MORE_ITEMS = NAV_ITEMS.filter((item) => !MOBILE_PRIMARY_IDS.includes(item.id));

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onGoBack: () => void;
  previousPage?: PageId;
  onQuickLog: () => void;
  todayDate: string;
  dataOrigin: DataOrigin;
  onSwitchToCleanWorkspace: () => void;
  recoveredFromCorruption: boolean;
  onDismissCorruptionBanner: () => void;
  storageAvailable: boolean;
  railCollapsed: boolean;
  onToggleRailCollapsed: () => void;
  levelInfo: LevelInfo;
  earnedBadgesCount: number;
  children: React.ReactNode;
}

export function AppShell({
  activePage,
  onNavigate,
  onGoBack,
  previousPage,
  onQuickLog,
  todayDate,
  dataOrigin,
  onSwitchToCleanWorkspace,
  recoveredFromCorruption,
  onDismissCorruptionBanner,
  storageAvailable,
  railCollapsed,
  onToggleRailCollapsed,
  levelInfo,
  earnedBadgesCount,
  children,
}: AppShellProps) {
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.id === activePage) ?? NAV_ITEMS[0];
  const prevNav = previousPage ? NAV_ITEMS.find((item) => item.id === previousPage) : undefined;
  const isInternalPage = activePage !== 'dashboard';
  const isMorePageActive = MOBILE_MORE_ITEMS.some((item) => item.id === activePage);

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMoreDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Desktop Vertical Collapsible Navigation Rail */}
      <aside
        aria-label="Primary Navigation"
        data-collapsed={railCollapsed ? 'true' : 'false'}
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-[#0A101D] border-r border-slate-800/80 min-h-screen sticky top-0 max-h-screen z-30 transition-[width] duration-200 ease-out ${
          railCollapsed ? 'w-[84px]' : 'w-[232px]'
        }`}
      >
        {/* Rail Header */}
        <div
          className={`h-16 flex items-center border-b border-slate-800/80 ${
            railCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            title="StudySprint AI"
            className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-white shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            {!railCollapsed && (
              <div className="text-left min-w-0">
                <span className="block text-sm font-semibold font-display tracking-tight text-white whitespace-nowrap truncate">
                  StudySprint AI
                </span>
                <span className="block text-[10px] text-cyan-300/90 font-medium whitespace-nowrap">
                  Learning Intelligence
                </span>
              </div>
            )}
          </button>

          {!railCollapsed && (
            <button
              type="button"
              onClick={onToggleRailCollapsed}
              aria-label="Collapse navigation rail"
              title="Collapse navigation rail"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {railCollapsed && (
          <div className="px-2 pt-3 flex justify-center">
            <button
              type="button"
              onClick={onToggleRailCollapsed}
              aria-label="Expand navigation rail"
              title="Expand navigation rail"
              className="w-10 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav
          className={`flex-1 px-2.5 py-3 space-y-1 ${
            railCollapsed ? 'overflow-visible' : 'overflow-y-auto'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <div key={item.id} className="relative group">
                <button
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  title={railCollapsed ? item.label : undefined}
                  className={`relative w-full flex items-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    railCollapsed
                      ? 'flex-col justify-center gap-1 py-2 px-1'
                      : 'gap-3 px-3 py-2.5 text-left'
                  } ${
                    active
                      ? 'bg-violet-600/20 text-white border border-violet-500/45'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-cyan-400"
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-cyan-300' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {railCollapsed ? (
                    <span className="text-[10px] leading-tight text-center max-w-full truncate px-0.5">
                      {item.shortLabel}
                    </span>
                  ) : (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>

                {/* Hover tooltip when collapsed */}
                {railCollapsed && (
                  <div
                    role="tooltip"
                    className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity hidden lg:block absolute left-full top-1/2 -translate-y-1/2 ml-2.5 z-50 px-2.5 py-1.5 rounded-md bg-[#0E1525] border border-slate-700 text-xs font-medium text-white shadow-lg whitespace-nowrap"
                  >
                    {item.label}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Rail Footer: Compact XP Level & Demo Workspace Action */}
        <div className="p-2.5 border-t border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('achievements')}
            title={`Level ${levelInfo.level}: ${levelInfo.title} · ${levelInfo.totalXp} XP · ${earnedBadgesCount}/7 badges`}
            className={`w-full rounded-lg bg-[#0E1525] border border-slate-800 hover:border-violet-500/40 transition-colors ${
              railCollapsed ? 'p-2 text-center' : 'p-2.5 text-left'
            }`}
          >
            {railCollapsed ? (
              <div className="space-y-0.5">
                <span className="block text-xs font-semibold font-mono-tabular text-cyan-300">
                  L{levelInfo.level}
                </span>
                <span className="block text-[10px] font-mono-tabular text-slate-400">
                  {levelInfo.totalXp} XP
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white truncate">
                    Lv.{levelInfo.level} {levelInfo.title}
                  </span>
                  <span className="font-mono-tabular text-cyan-300 shrink-0">
                    {levelInfo.totalXp} XP
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                    style={{ width: `${levelInfo.progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
                  <span>{earnedBadgesCount}/7 badges</span>
                  <span>{levelInfo.progressPercent}%</span>
                </div>
              </div>
            )}
          </button>

          {!railCollapsed && dataOrigin === 'demo' && (
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Demo Profile</span>
              </div>
              <button
                type="button"
                onClick={onSwitchToCleanWorkspace}
                className="w-full px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-slate-900 hover:bg-slate-800 text-cyan-200 border border-cyan-500/30 transition-colors whitespace-nowrap"
              >
                Start Empty Workspace
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile "More" Navigation Drawer */}
      {moreDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="More Navigation Destinations"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
            onClick={() => setMoreDrawerOpen(false)}
          />
          <div className="relative z-10 bg-[#0A101D] border-t border-slate-800 rounded-t-2xl p-4 pb-6 space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-white">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold font-display text-white">More Sections</p>
                  <p className="text-[11px] text-slate-400 font-mono-tabular">
                    Level {levelInfo.level} · {levelInfo.totalXp} XP · {earnedBadgesCount}/7 badges
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreDrawerOpen(false)}
                aria-label="Close more menu"
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left text-sm font-medium transition-colors min-h-[48px] ${
                      active
                        ? 'bg-violet-600/20 border-violet-500/45 text-white'
                        : 'bg-[#0E1525] border-slate-800 text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-cyan-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {dataOrigin === 'demo' && (
              <button
                type="button"
                onClick={() => {
                  onSwitchToCleanWorkspace();
                  setMoreDrawerOpen(false);
                }}
                className="w-full px-3.5 py-2.5 text-xs font-medium rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-200 border border-cyan-500/30 transition-colors"
              >
                Switch from Demo Profile to Empty Workspace
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 px-3 sm:px-6 bg-[#070B14]/95 backdrop-blur-sm border-b border-slate-800/80 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {isInternalPage && (
              <button
                type="button"
                onClick={onGoBack}
                aria-label="Go back"
                title={prevNav ? `Back to ${prevNav.label}` : 'Back to Command Dashboard'}
                className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 px-2 sm:px-3 rounded-lg bg-[#0E1525] border border-slate-700/80 text-slate-200 hover:text-white hover:border-violet-500/60 hover:bg-slate-800/80 transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">
                  Back
                </span>
              </button>
            )}

            <span className="text-sm sm:text-lg font-semibold font-display text-white truncate">
              {activeNav.label}
            </span>
          </div>

          <div
            className={`hidden ${
              isInternalPage ? 'xl:flex' : 'md:flex'
            } items-center gap-2 text-xs text-slate-400 whitespace-nowrap shrink-0`}
          >
            <span>Rolling 7-day window</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              {formatDisplayDate(todayDate)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isInternalPage && (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                aria-label="Return to Dashboard"
                title="Return to Command Dashboard"
                className="inline-flex items-center justify-center gap-1.5 min-w-[40px] h-10 sm:h-9 px-2 sm:px-3 rounded-lg border border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-800 transition-colors text-xs font-medium whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
            )}

            <button
              type="button"
              onClick={onQuickLog}
              aria-label="Log Session"
              className="inline-flex items-center gap-1.5 sm:gap-2 h-10 sm:h-9 px-2.5 sm:px-4 text-xs sm:text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Log Session</span>
            </button>
          </div>
        </header>

        {/* System Resilience Notices (only shown if needed) */}
        {(recoveredFromCorruption || !storageAvailable) && (
          <div className="px-4 sm:px-6 pt-4 space-y-2 max-w-7xl w-full mx-auto">
            {recoveredFromCorruption && (
              <div
                role="status"
                className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-200 text-xs sm:text-sm"
              >
                <span>
                  Corrupted or unreadable local storage entries were detected and safely cleaned so the app could continue running.
                </span>
                <button
                  type="button"
                  onClick={onDismissCorruptionBanner}
                  className="text-xs font-medium text-amber-300 hover:text-white whitespace-nowrap shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}
            {!storageAvailable && (
              <div
                role="status"
                className="px-4 py-2.5 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-200 text-xs sm:text-sm"
              >
                Browser localStorage is unavailable in this environment. Changes are kept in memory for this tab session only.
              </div>
            )}
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 pt-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation (Pure Navigation Destinations) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0A101D]/95 backdrop-blur-md border-t border-slate-800/80 grid grid-cols-5 px-1"
      >
        {MOBILE_PRIMARY_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[10px] font-medium transition-colors ${
                active ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
              <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreDrawerOpen((prev) => !prev)}
          aria-expanded={moreDrawerOpen}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-[10px] font-medium transition-colors ${
            moreDrawerOpen || isMorePageActive ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span className="truncate max-w-full px-0.5">More</span>
        </button>
      </nav>
    </div>
  );
}
