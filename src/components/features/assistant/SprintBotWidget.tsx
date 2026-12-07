import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, MoreVertical, RotateCcw, Send, X } from 'lucide-react';
import {
  clampButtonPosition,
  computeChatPanelPosition,
  getDefaultButtonPosition,
  hasExceededDragThreshold,
  loadAssistantPosition,
  saveAssistantPosition,
  SPRINTBOT_BUTTON_SIZE,
  ZERO_INSETS,
  type Point,
  type SafeAreaInsets,
  type ViewportSize,
} from '../../../lib/assistantPosition';
import {
  DEFAULT_SPRINTBOT_SUGGESTIONS,
  generateLocalSprintBotReply,
  serializeContextForServer,
  type SprintBotStudyContext,
} from '../../../lib/sprintbot';
import type { ChatMessage } from '../../../types/study';

interface SprintBotWidgetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studyContext: SprintBotStudyContext;
}

interface DragSession {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startButtonX: number;
  startButtonY: number;
  active: boolean;
}

const WELCOME_MESSAGE =
  "Hey! I'm SprintBot, your StudySprint assistant. I can help you navigate the platform, understand your study progress and decide what to focus on next. What would you like help with?";

function readViewportSize(): ViewportSize {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width ?? window.innerWidth),
    height: Math.round(vv?.height ?? window.innerHeight),
  };
}

function readSafeAreaInsets(): SafeAreaInsets {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return ZERO_INSETS;
  }
  const styles = window.getComputedStyle(document.documentElement);
  const parsePx = (prop: string): number => {
    const val = Number.parseFloat(styles.getPropertyValue(prop));
    return Number.isFinite(val) && val > 0 ? val : 0;
  };
  return {
    top: parsePx('--sat'),
    right: parsePx('--sar'),
    bottom: parsePx('--sab'),
    left: parsePx('--sal'),
  };
}

function renderFormattedMessage(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((rawLine, lineIdx) => {
    const cleanLine = rawLine.replace(/^\s*[\*\-]\s+/, '• ');
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx} className={lineIdx > 0 ? 'block mt-1' : 'block'}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={partIdx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={partIdx}>{part}</React.Fragment>;
        })}
      </span>
    );
  });
}

function SprintBotAvatar({
  className = 'w-8 h-8',
  isOpen = false,
}: {
  className?: string;
  isOpen?: boolean;
}) {
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sprintbotHeadGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
        <linearGradient id="sprintbotVisorGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#082F49" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>

      {/* Antenna stem + beacon */}
      <path
        d="M22 5.5v4.5"
        stroke="#67E8F9"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="22" cy="4.5" r="2.6" fill="#22D3EE" />

      {/* Side ear pods */}
      <rect x="4.5" y="18" width="4" height="9" rx="2" fill="#A78BFA" />
      <rect x="35.5" y="18" width="4" height="9" rx="2" fill="#22D3EE" />

      {/* Head shell */}
      <rect
        x="8"
        y="10"
        width="28"
        height="24"
        rx="8.5"
        fill="#0D1426"
        stroke="url(#sprintbotHeadGrad)"
        strokeWidth="2.4"
      />

      {/* Glowing visor screen */}
      <rect
        x="11.5"
        y="14"
        width="21"
        height="12.5"
        rx="5"
        fill="url(#sprintbotVisorGrad)"
        stroke="#38BDF8"
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {/* Friendly glowing eyes */}
      {isOpen ? (
        <>
          <path
            d="M15.5 20c.8-1.4 2.4-1.4 3.2 0"
            stroke="#67E8F9"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M25.3 20c.8-1.4 2.4-1.4 3.2 0"
            stroke="#67E8F9"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : (
        <>
          <circle cx="17" cy="20" r="2.2" fill="#67E8F9" />
          <circle cx="27" cy="20" r="2.2" fill="#67E8F9" />
        </>
      )}

      {/* Friendly smile line */}
      <path
        d="M17.5 29.3c1.3 1.2 7.7 1.2 9 0"
        stroke="#A5F3FC"
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function SprintBotWidget({
  open,
  onOpenChange,
  studyContext,
}: SprintBotWidgetProps) {
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [statusChecked, setStatusChecked] = useState<boolean>(false);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'sprintbot-welcome',
      role: 'assistant',
      text: WELCOME_MESSAGE,
      timestamp: new Date().toISOString(),
      mode: 'local',
      suggestions: DEFAULT_SPRINTBOT_SUGGESTIONS,
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [positionStatus, setPositionStatus] = useState<string>('');

  const [viewport, setViewport] = useState<ViewportSize>(() => readViewportSize());
  const [insets, setInsets] = useState<SafeAreaInsets>(() => readSafeAreaInsets());
  const initialPlacement = useMemo(
    () => loadAssistantPosition(readViewportSize(), readSafeAreaInsets()),
    []
  );
  const [buttonPos, setButtonPos] = useState<Point>(initialPlacement.point);
  const [isDefaultPosition, setIsDefaultPosition] = useState<boolean>(initialPlacement.isDefault);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const viewportRef = useRef<ViewportSize>(viewport);
  const insetsRef = useRef<SafeAreaInsets>(insets);
  const buttonPosRef = useRef<Point>(buttonPos);
  const isDefaultRef = useRef<boolean>(isDefaultPosition);
  const dragSessionRef = useRef<DragSession | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const suppressTimerRef = useRef<number | null>(null);
  const prevUserSelectRef = useRef<string>('');

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    insetsRef.current = insets;
  }, [insets]);

  useEffect(() => {
    buttonPosRef.current = buttonPos;
  }, [buttonPos]);

  useEffect(() => {
    isDefaultRef.current = isDefaultPosition;
  }, [isDefaultPosition]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/sprintbot/status')
      .then((res) => (res.ok ? res.json() : { aiAvailable: false }))
      .then((data: { aiAvailable?: boolean; available?: boolean }) => {
        if (!cancelled) {
          setAiAvailable(Boolean(data.aiAvailable ?? data.available));
          setStatusChecked(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAiAvailable(false);
          setStatusChecked(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-clamp safely on window resize, orientation change, or mobile visualViewport (keyboard) changes
  useEffect(() => {
    const syncViewportAndPosition = () => {
      const nextViewport = readViewportSize();
      const nextInsets = readSafeAreaInsets();
      viewportRef.current = nextViewport;
      insetsRef.current = nextInsets;
      setViewport(nextViewport);
      setInsets(nextInsets);

      if (dragSessionRef.current?.active) {
        return;
      }

      if (isDefaultRef.current) {
        const nextDefault = getDefaultButtonPosition(nextViewport, nextInsets);
        buttonPosRef.current = nextDefault;
        setButtonPos(nextDefault);
      } else {
        const clamped = clampButtonPosition(buttonPosRef.current, nextViewport, nextInsets);
        buttonPosRef.current = clamped;
        setButtonPos(clamped);
      }
    };

    syncViewportAndPosition();
    window.addEventListener('resize', syncViewportAndPosition);
    window.addEventListener('orientationchange', syncViewportAndPosition);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewportAndPosition);

    return () => {
      window.removeEventListener('resize', syncViewportAndPosition);
      window.removeEventListener('orientationchange', syncViewportAndPosition);
      vv?.removeEventListener('resize', syncViewportAndPosition);
    };
  }, []);

  // Global pointer tracking for smooth mouse & touch dragging
  useEffect(() => {
    const endDrag = (pointerId: number) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== pointerId) return;

      document.body.style.userSelect = prevUserSelectRef.current;

      if (session.active) {
        suppressNextClickRef.current = true;
        if (suppressTimerRef.current !== null) {
          window.clearTimeout(suppressTimerRef.current);
        }
        suppressTimerRef.current = window.setTimeout(() => {
          suppressNextClickRef.current = false;
          suppressTimerRef.current = null;
        }, 140);

        isDefaultRef.current = false;
        setIsDefaultPosition(false);
        saveAssistantPosition(buttonPosRef.current, { isDefault: false });
      }

      setIsDragging(false);
      dragSessionRef.current = null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      const startPoint = { x: session.startClientX, y: session.startClientY };
      const currentPoint = { x: e.clientX, y: e.clientY };

      if (!session.active) {
        if (!hasExceededDragThreshold(startPoint, currentPoint)) {
          return;
        }
        session.active = true;
        prevUserSelectRef.current = document.body.style.userSelect;
        document.body.style.userSelect = 'none';
        setIsDragging(true);
        setMenuOpen(false);
      }

      const dx = e.clientX - session.startClientX;
      const dy = e.clientY - session.startClientY;
      const clamped = clampButtonPosition(
        { x: session.startButtonX + dx, y: session.startButtonY + dy },
        viewportRef.current,
        insetsRef.current
      );
      buttonPosRef.current = clamped;
      setButtonPos(clamped);
    };

    const handlePointerUp = (e: PointerEvent) => endDrag(e.pointerId);
    const handlePointerCancel = (e: PointerEvent) => endDrag(e.pointerId);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      if (dragSessionRef.current?.active) {
        document.body.style.userSelect = prevUserSelectRef.current;
      }
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (open) {
      setHasInteracted(true);
      scrollEndRef.current?.scrollIntoView({ behavior: 'auto' });
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
    setMenuOpen(false);
  }, [open, messages.length, loading]);

  // Close options menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDownOutside = (e: PointerEvent) => {
      if (
        menuContainerRef.current &&
        e.target instanceof Node &&
        !menuContainerRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDownOutside);
    return () => window.removeEventListener('pointerdown', handlePointerDownOutside);
  }, [menuOpen]);

  const handleClose = () => {
    setMenuOpen(false);
    onOpenChange(false);
  };

  const handleResetPosition = useCallback(() => {
    const defaultPoint = getDefaultButtonPosition(viewportRef.current, insetsRef.current);
    isDefaultRef.current = true;
    buttonPosRef.current = defaultPoint;
    setIsDefaultPosition(true);
    setButtonPos(defaultPoint);
    saveAssistantPosition(defaultPoint, { isDefault: true });
    setMenuOpen(false);
    setPositionStatus('Assistant position reset to default corner.');
    window.setTimeout(() => setPositionStatus(''), 2500);
  }, []);

  const handleButtonPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    suppressNextClickRef.current = false;
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startButtonX: buttonPosRef.current.x,
      startButtonY: buttonPosRef.current.y,
      active: false,
    };
  };

  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (suppressNextClickRef.current || isDragging) {
      suppressNextClickRef.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onOpenChange(!open);
  };

  const handlePanelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      handleClose();
      launcherRef.current?.focus();
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    if (aiAvailable) {
      try {
        const response = await fetch('/api/sprintbot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            context: serializeContextForServer(studyContext),
          }),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            reply?: string;
            mode?: 'ai' | 'local';
            suggestions?: string[];
          };
          if (data.reply) {
            setMessages((prev) => [
              ...prev,
              {
                id: `bot-${Date.now()}`,
                role: 'assistant',
                text: data.reply!,
                timestamp: new Date().toISOString(),
                mode: data.mode ?? 'ai',
                suggestions: data.suggestions ?? DEFAULT_SPRINTBOT_SUGGESTIONS,
              },
            ]);
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fall through cleanly to local study assistant
      }
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const delayMs = prefersReducedMotion ? 0 : 180;
    window.setTimeout(() => {
      const localReply = generateLocalSprintBotReply(trimmed, studyContext);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: localReply.text,
          timestamp: new Date().toISOString(),
          mode: 'local',
          suggestions: localReply.suggestions,
        },
      ]);
      setLoading(false);
    }, delayMs);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const panelRect = useMemo(
    () => computeChatPanelPosition(buttonPos, viewport, insets),
    [buttonPos, viewport, insets]
  );

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const activeSuggestions =
    messages.length <= 1
      ? DEFAULT_SPRINTBOT_SUGGESTIONS
      : lastAssistant?.suggestions ?? DEFAULT_SPRINTBOT_SUGGESTIONS;

  const showNotificationDot = !open && !hasInteracted && studyContext.alerts.length > 0;
  const headerStatusText = !statusChecked
    ? 'Local Study Engine'
    : aiAvailable
      ? 'AI Connected'
      : 'Local Study Engine';

  const hideButtonWhileOpen = open && panelRect.hideLauncher;

  return (
    <>
      {/* Persistent Draggable Floating Robot Button */}
      <button
        ref={launcherRef}
        type="button"
        data-testid="sprintbot-launcher"
        data-dragging={isDragging ? 'true' : 'false'}
        data-default-position={isDefaultPosition ? 'true' : 'false'}
        onPointerDown={handleButtonPointerDown}
        onClick={handleButtonClick}
        aria-expanded={open}
        aria-controls="sprintbot-chat-panel"
        aria-label={open ? 'Close SprintBot study assistant' : 'Open SprintBot study assistant'}
        title="SprintBot — Drag to move or tap to open"
        style={{
          transform: `translate3d(${buttonPos.x}px, ${buttonPos.y}px, 0)`,
          width: `${SPRINTBOT_BUTTON_SIZE}px`,
          height: `${SPRINTBOT_BUTTON_SIZE}px`,
        }}
        className={`fixed left-0 top-0 z-50 group rounded-2xl p-[2px] select-none touch-none bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 ${
          isDragging
            ? 'cursor-grabbing transition-none shadow-[0_16px_40px_rgba(34,211,238,0.5)] ring-2 ring-cyan-300/75'
            : 'cursor-grab transition-[transform,box-shadow] duration-200 ease-out shadow-[0_10px_28px_rgba(91,33,182,0.45)] hover:shadow-[0_12px_34px_rgba(34,211,238,0.4)]'
        } ${hideButtonWhileOpen ? 'hidden' : 'inline-flex'}`}
      >
        <span
          className={`w-full h-full rounded-[14px] bg-[#0B1222] flex items-center justify-center relative overflow-hidden transition-transform duration-150 ${
            isDragging
              ? 'scale-[1.06]'
              : 'group-hover:scale-[1.04] group-active:scale-[0.98]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-0 bg-gradient-to-br from-violet-600/20 via-transparent to-cyan-500/20 transition-opacity ${
              isDragging ? 'opacity-100' : 'opacity-90 group-hover:opacity-100'
            }`}
          />
          <SprintBotAvatar
            className={`w-9 h-9 relative z-10 ${!open && !isDragging ? 'sprintbot-float' : ''}`}
            isOpen={open}
          />
        </span>

        {showNotificationDot && (
          <span
            aria-label={`${studyContext.alerts.length} study alert${
              studyContext.alerts.length === 1 ? '' : 's'
            } ready`}
            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyan-400 border-2 border-[#070B14] shadow-sm pointer-events-none"
          />
        )}
      </button>

      {/* Expandable Floating Chat Panel positioned intelligently near robot */}
      {open && (
        <section
          id="sprintbot-chat-panel"
          role="dialog"
          aria-modal="false"
          aria-label="SprintBot Your Study Assistant"
          onKeyDown={handlePanelKeyDown}
          style={{
            left: `${panelRect.left}px`,
            top: `${panelRect.top}px`,
            width: `${panelRect.width}px`,
            height: `${panelRect.height}px`,
          }}
          className={`fixed z-[60] flex flex-col rounded-2xl bg-[#0A101D] border border-violet-500/45 shadow-[0_20px_50px_rgba(2,6,23,0.8)] overflow-hidden ${
            isDragging ? 'transition-none' : 'transition-[left,top,width,height] duration-150 ease-out'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#0E1525] border-b border-slate-800/90 flex items-center justify-between gap-2 shrink-0 relative">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600/30 to-cyan-500/20 border border-cyan-500/35 flex items-center justify-center shrink-0">
                <SprintBotAvatar className="w-7 h-7" isOpen />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold font-display text-white truncate">
                    SprintBot
                  </h2>
                  {statusChecked && aiAvailable && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 whitespace-nowrap">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                      />
                      Online
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Your Study Assistant ·{' '}
                  <span className="text-cyan-300">{headerStatusText}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <div ref={menuContainerRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="SprintBot options"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  title="SprintBot options"
                  className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="SprintBot settings"
                    className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-[#0E1525] border border-slate-700/90 shadow-2xl py-1.5 z-20"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleResetPosition}
                      className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:text-white hover:bg-slate-800/80 inline-flex items-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Reset assistant position</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Minimize SprintBot"
                title="Minimize SprintBot"
                className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close SprintBot"
                title="Close SprintBot"
                className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {positionStatus && (
            <div
              role="status"
              aria-live="polite"
              className="px-3.5 py-1.5 bg-cyan-500/10 border-b border-cyan-500/25 text-[11px] text-cyan-200 shrink-0"
            >
              {positionStatus}
            </div>
          )}

          {/* Conversation History */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#070B14]/75">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#0E1525] border border-slate-800 text-slate-200'
                  }`}
                >
                  {msg.role === 'assistant' ? renderFormattedMessage(msg.text) : msg.text}
                </div>
                {msg.role === 'assistant' && msg.mode && (
                  <span className="mt-1 px-1 text-[10px] font-mono-tabular text-slate-500">
                    {msg.mode === 'ai' ? 'Gemini AI' : 'Local Study Engine'}
                  </span>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start" aria-live="polite">
                <div className="rounded-xl px-3.5 py-2.5 bg-[#0E1525] border border-slate-800 text-xs text-cyan-300 inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 motion-safe:animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 motion-safe:animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 motion-safe:animate-bounce" />
                  </span>
                  <span>SprintBot is thinking...</span>
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Suggested Prompt Chips */}
          <div className="px-3 py-2 border-t border-slate-800/80 bg-[#0A101D] flex flex-wrap gap-1.5 shrink-0">
            {(messages.length <= 1 ? activeSuggestions : activeSuggestions.slice(0, 3)).map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(suggestion)}
                  className="px-2.5 py-1 text-[11px] rounded-md bg-[#0E1525] border border-slate-700/80 text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors text-left"
                >
                  {suggestion}
                </button>
              )
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-slate-800 bg-[#0E1525] flex items-center gap-2 shrink-0"
          >
            <label htmlFor="sprintbot-input" className="sr-only">
              Ask SprintBot a question
            </label>
            <input
              ref={inputRef}
              id="sprintbot-input"
              type="text"
              maxLength={400}
              placeholder="Ask about your study progress or app..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 focus:border-cyan-500 text-xs sm:text-sm text-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:pointer-events-none text-white transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
