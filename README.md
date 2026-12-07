# StudySprint AI — Your Learning Intelligence System

**IAIB 2026 | Problem Statement 03 — StudySprint: Smart Study Planner**

## Overview

**StudySprint AI** is a browser-based Learning Intelligence System designed to help students record daily study sessions, understand how their study time is distributed across subjects, identify low-confidence areas, detect neglected subjects early, monitor rolling 7-day study goals and streaks, earn verifiable XP and achievement badges, and get real-time guidance from **SprintBot**.

### Target Users
- High school, university, and competitive-exam students who want an immediate, privacy-first way to organize revision without creating an account.

---

## Six Mandatory StudySprint Features Implemented

1. **F1 — Add an Entry (`Study Logger`)**
   - Validated form (`Zod`) requiring local calendar **Date**, non-blank **Subject**, positive **Minutes studied** (`1–1,440`), and integer **Confidence rating (`1–5`)** plus optional topic notes.
   - Rejects blank subjects, zero/negative minutes, impossible calendar dates (e.g., `2026-02-30`), future dates, and out-of-range confidence scores with clear inline validation messages.

2. **F2 — Saved History (`Study History`)**
   - Persists all sessions, goals, XP ledger, badges, and rail preferences in browser `localStorage` under a versioned schema (`studysprint_ai_storage_v1`), surviving refreshes and browser restarts without login.
   - Orders sessions newest-first (`date` descending, then `createdAt` descending).

3. **F3 — Edit & Delete**
   - Every recorded session supports editing via a pre-populated modal form (accessible both in **Study History** and via **Quick Edit** on **Command Dashboard**) and deletion guarded by a confirmation dialog.
   - All dependent metrics, charts, alerts, signals, streaks, XP, and badges recalculate immediately.

4. **F4 — Filter & Search**
   - Live search across subject names and notes, subject dropdown filter, start/end date-range filters, one-click reset, and dedicated empty state.

5. **F5 — Weekly Goal & Command Dashboard**
   - Configurable weekly study-hours target evaluated strictly against the **rolling 7-day window** (today + the 6 preceding local calendar days).
   - Dedicated **Weekly Goals** workspace with daily pacing guidance and a transparent **Study Streak System**.

6. **F6 — Dynamic Smart Alerts**
   - **Neglected Subject Alert**: Flags any subject not studied for 3 or more calendar days (plus tracked subjects with 0 sessions). Clears automatically when a session is logged.
   - **Weekly Goal Alert**: Tracks remaining hours toward the rolling 7-day goal and transitions cleanly when met.

---

## Navigation, Gamification & SprintBot Upgrades

- **Collapsible Vertical Navigation Rail (Desktop) & Mobile Bottom Bar**:
  - Compact left-side rail (`84px` collapsed with hover tooltips, `232px` expanded) covering all 10 workspaces: **Command Dashboard**, **Study Logger**, **Study History**, **Learning Analytics**, **Revision Radar**, **Study Coach**, **Focus Timer**, **Weekly Goals**, **Achievements**, and **Settings**.
  - Mobile devices use a fixed bottom navigation bar (**Dashboard**, **Log**, **History**, **Analytics**, **SprintBot**, and **More** drawer) paired with a persistent top-left **Back Arrow** and **Dashboard** shortcut synchronized with browser Back/Forward history (`popstate`).
- **StudySprint XP, Progressive Levels & Anti-Abuse Ledger**:
  - Awards `+10 XP` per valid study session, `+20 XP` first-session bonus, `+15 XP` per completed revision recommendation, `+20 XP` for 3 study days in a week, `+40 XP` for a 7-day streak, and `+50 XP` for reaching the weekly goal.
  - Anti-abuse guardrails block XP on page navigation, prevent duplicate XP on edits, reverse eligible rewards upon deletion, and block XP farming via identical delete-and-recreate session fingerprints.
- **7 Achievement Badges (`Achievements`)**:
  - `FIRST STEP`, `STUDY EXPLORER`, `CONSISTENCY STARTER`, `WEEKLY CHAMPION`, `REVISION MASTER`, `SEVEN-DAY STREAK`, and `FOCUS MASTER`.
- **SprintBot Assistant (Hybrid Gemini AI + Transparent Local Engine)**:
  - Floating bottom-right assistant (`SprintBot` tab on mobile) serving as a Website Guide, live Study Data Assistant, and realistic Motivator.
  - Connects via server-side `/api/sprintbot` (`@google/genai` using `GEMINI_API_KEY` on Express) when available, and transparently runs the deterministic local Study Engine offline/unconfigured without fabricating exam marks or predictions.

---

## Technology Stack

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Lucide React + Zod + date-fns
- **Backend**: Express + `tsx` serving `/api/sprintbot` & `/api/sprintbot/status` (`@google/genai`) alongside Vite dev middleware
- **Testing**: Node.js built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx`, plus Playwright CLI browser verification

---

## Setup & Testing Instructions

```bash
# 1. Install dependencies
npm install

# 2. Start local full-stack development server (port 3000)
npm run dev

# 3. Run deterministic unit tests (logic, validation, gamification, SprintBot, storage)
npx tsx --test src/lib/calculations.test.ts

# 4. Typecheck and build production bundle
npm run lint
npm run build
```
