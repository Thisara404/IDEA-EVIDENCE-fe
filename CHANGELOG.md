# Changelog — IdeaEvidence Frontend

All notable changes to the Next.js frontend (`/frontend`) are documented in this file.

## [Unreleased] — UI Refresh ("Field Notes" design system), branch `ui-refresh`

### Changed
- **Design system** (`globals.css`, `tailwind.config.ts`):
  - Warm paper neutrals, ink-black primary buttons, and a single cobalt accent. The indigo-to-violet gradients, glass blur and glows are gone.
  - Cards use solid surfaces with hairline borders.
  - **Light is now the default theme.** A saved preference still wins. The dark theme was rebuilt as neutral charcoal.
  - All existing class names (`prism-card`, `btn-brand`, `pill-*`, `seg-*`) are kept, so components did not need rewriting.
- **Typography:**
  - Inter never actually loaded (Google Fonts download failure), so every page fell back to Arial.
  - Fonts are now bundled with the app: Instrument Sans for the UI and Fraunces for display headings (`@fontsource-variable/*`), with no runtime Google request.
  - Larger type scale (`text-xs` is 13px). The 9–11px labels are now 11–12.5px.
  - Bold is now semibold, and corners are calmer.
- **Landing page (`/` and `/dashboard` when signed out):** a new marketing page (`MarketingLanding`) with:
  - a hero and idea prompt
  - the product preview
  - "How it works" in 3 steps, plus the CLARITY-X verdict scale
  - "Why evidence" principles, a closing call to action and a footer
- **Navbar:** visitors see "How it works", "Why evidence", Sign in and Get started instead of app-only actions.
- **Dashboard (signed in):** a greeting, a "Start new idea" box, and a workspace grid that replaces the sideways-scrolling shelf.
- **Chat:**
  - User messages use a soft neutral bubble, and coach replies show as plain text.
  - The column is a readable ~760px wide.
  - On phones the sidebar starts collapsed.
- **Auth modal:** the AI-style glass-cube artwork was replaced by a calm brand panel. The Google button requests English (`locale: 'en'`).
- **Copy cleanup:** removed "100% Precision", "100% Validation …" and "Live Interactive Preview"; uppercase micro-labels are now sentence case.
- **Scorecard:** "Self-assessed" is now a quiet dashed tag instead of an amber badge on every row.
- **Charts:** recolored to the new palette.
- The silk background (`RouteSilkBackdrop`) is no longer rendered. Its component files remain, unused.

### Changed — custom controls and readability pass
- **No browser-default controls left:**
  - `PrismSelect` was rebuilt:
    - The menu is a portal that flips up when space runs out and grows to fit its labels, so it is never clipped.
    - Keyboard support: arrow keys, Home/End, type-ahead, Enter and Escape.
    - Options can carry a one-line `description`.
    - New `variant="chip"` and `prefix` props for inline use.
  - Scrollbars are thin, rounded and follow the theme.
  - The new `TooltipLayer` replaces every native `title` tooltip.
  - The new `NumberField` replaces number spinners.
  - `<details class="disclosure">` gets a chevron in place of the triangle.
  - Modal and drawer backdrops are no longer blurred.
  - Toasts are solid ink with a status dot.
- **Workspace side rail:**
  - It fits its content instead of stretching to the bottom of the screen.
  - The collapsed width (58px) centres the icons exactly.
  - Section labels no longer shift when it expands. Labels are sentence case.
- **Hypotheses & risks:**
  - Each hypothesis card shows a rank coloured by risk, the statement, short "How to test" and "Passes if" lines, and a row of compact chip selects.
  - Impact, uncertainty and status options explain themselves.
  - Deleting a hypothesis now asks for confirmation.
  - The matrix view's copy is simpler.
- **Validation plan:** each method shows its name, match, a summary and "Why it fits". The steps, limitations and sources fold behind "How to run it", which opens automatically once you choose the method.
- **Experiments:** the pass mark is the key line on each card. The steps and interview questions fold away.
- **Evidence:** cleaner cards with a quote block and "Source" / "Limitation" columns.
- **Decision:** sentence-case options with radio indicators and a "Suggested" marker. Next actions are a numbered list.
- **Tab headers:** a shared, card-less `TabHeader` holds a title, one line of description and the actions.
- Internal rule codes such as "(BR-01)" are stripped from backend explanations before display (`lib/copy.ts`).

---

## [0.5.0] - 2026-12-05 — Idea Story in Chat

### Added
- **`IdeaStoryProgress`**: appears above the composer in chats with no workspace attached.
  - Shows "Idea story · X/8", a progress bar and a chip for each required fact.
  - Shows the latest CLARITY-X score once the idea has been scored. Hidden after the workspace is created.
  - The `AiCoachDrawer` uses a compact version.
- **Workspace card** (`ChatMessageBubble`): shows CLARITY-X % and verdict, dimension bars (`DimensionBars`), and a **Create Workspace** button.
  - Clicking it creates the workspace on the server, selects it, refreshes threads, shows "Workspace created · N% verdict", and opens `/dashboard`.
  - Once applied, the card shows **Workspace created · Open**, which links to the project.
- Tool chips for the story tools: "Updated idea story" and "Scored idea".

### Changed
- Empty-state copy in the full chat and drawer explains that the coach will interview the founder when no workspace is attached.

---

## [0.4.1] - 2026-12-05 — Security: Google Sign-In & Admin Page

### Security
- Removed the demo "Continue with Google" chooser (`AuthModal`). It sent a typed email to the server instead of a Google token. The Google button now appears only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set.
- `api.auth.googleLogin` now takes only `{ idToken }`.
- `/admin/methodology` shows an "Admin access required" screen to non-admins and no longer loads the cross-user tracker for them. Load and trigger errors now show a toast instead of failing unhandled.

---

## [0.4.0] - 2026-12-05 — Coach Agent UI

### Added
- **Multi-card coach replies** (`ChatMessageBubble`): renders `cards[]`, and still renders the legacy single `card`.
  - Each card has its own applying state.
  - Apply buttons: Add to Risk Board, Create Experiment, Update Brief, Log Evidence.
  - Script cards copy to the clipboard. Assessment cards open `/assessment` seeded with the agent's idea summary.
- **Tool-trace chips** show what the coach read or drafted (one chip per tool). An **Offline coach** badge appears when the deterministic fallback answered.
- **Workspace picker** (`FullChatView`, `AiCoachDrawer`): the pill is always visible. A new **No workspace · new idea** option detaches the workspace.

### Changed
- Card apply now calls `api.chat.applyCard(threadId, messageId, cardId)`, which runs the write on the server. The browser no longer makes the write calls itself.
- After apply, the UI refreshes projects and calls `notifyWorkspaceChanged()`.
- The chat shows and sends only the workspace actually attached to the thread. It no longer falls back to the active or first workspace.
- Dashboard idea prompts start a discovery chat with no workspace attached.
- The drawer's Audit and Outreach DM quick actions appear only when a workspace is attached.
- Message text and card bodies keep line breaks (`whitespace-pre-wrap`).
- `api.chat.updateThread` accepts `mentionProjectId: string | null`.

### Removed
- `api.chat.markCardApplied`.

---

## [0.3.0] - 2026-12-03 — Obsidian Prism Full Refactor (Pass 1–3)

### Added
- **Obsidian Prism Theme & Custom Primitives**:
  - Added semantic dark/light theme tokens in `globals.css` (`ThemeContext`), `<PrismLogo />`, `<PrismSelect />` (replacing all native `<select>` elements), `<SegmentedControl />`, `<ToastProvider />`, `<ConfirmModal />`, `<SlideOverDrawer />`, and `<Skeleton />`.
- **Universal App Shell, AI Chat & Dedicated Survey**:
  - Refactored `Navbar.tsx` (Workspace switcher dropdown with `%` score badges, Chat, Idea Assessment, `⌘K`, `+ Log Evidence`), `/dashboard` scrollable shelf, `/chat` & `/chat/[threadId]`, `AiCoachDrawer`, `/assessment` + `BottomRightFloatingStack` corner dock, floating Apple glassmorphism `GlassSidebarRail`, inline workspace rename, and `SettingsTab`.
- **100% Validation Scorecard, Chart.js Comparison Curve & 3×3 Risk Matrix**:
  - Built `ScorecardTab` + `ScoreComparisonChart` comparing `Your Idea (%)` and `Verified Proof Only (%)` against Airbnb (`94%`), Uber (`99%`), and Canva (`100%`), interactive 20-parameter scoring pills, and Highest-Leverage Booster actions.
  - Added `List | 3×3 Matrix` toggle (`SegmentedControl`) and dimension filter cards to `HypothesesRisksTab`.
- **Quick Evidence Capture, `⌘K` Command Palette & Mobile Bottom Bar**:
  - Added 30s `QuickEvidenceModal` (with quote dictation, signal direction, 4 origin pills, and pre-linked hypotheses), global `CommandPalette`, and fixed 5-item `MobileBottomBar`.

### Removed
- Deleted dual `Guided` / `Advanced` mode toggles, raw `/100` or `pts` labels, internal PRD codes, framework codenames, `Sparkles` icons, native `<select>` elements, `window.confirm`/`alert`, and unused `GamifiedSurveyModal.tsx`.

---

## [0.2.1] - 2026-11-28 — Google OAuth GIS & Hydration/Webpack Fixes

### Added
- **Real Google Identity Services (GIS) Integration** (`src/app/login/page.tsx`):
  - Loads `https://accounts.google.com/gsi/client` when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set in `.env.local`, renders the official Google Sign-In button, and sends `idToken` to `POST /api/v1/auth/google`.
  - Preserves the 1-click local Google chooser when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is empty.

### Fixed
- **Hydration Mismatch Overlay** (`src/app/layout.tsx`): Added `suppressHydrationWarning` to `<html>` and `<body>` so browser extensions (e.g., Grammarly) injecting DOM attributes do not trigger React hydration errors.
- **Dev Webpack Cache** (`next.config.mjs`): Disabled webpack dev filesystem cache (`config.cache = false`) to prevent `__webpack_modules__[moduleId] is not a function` errors.

---

## [0.2.0] - 2026-11-28 — Phase 2: Minimalist UI, Lovable Chat & Gamified Survey Dock

### Changed
- **Minimalist Color Palette** (`src/app/globals.css`, `src/components/Navbar.tsx`, `src/app/page.tsx`, `src/app/dashboard/page.tsx`):
  - Redesigned entry and workspace to a distraction-free monochrome palette (`#FFFFFF`, `#0F172A`, `#E2E8F0`) with a `#22C55E` gamified progress bar.
- **Lovable-Style AI Chat Workspace** (`src/app/page.tsx`, `src/app/dashboard/page.tsx`):
  - Added centered conversational idea prompt composer that initiates the adaptive survey from natural language input.

### Added
- **Gamified Adaptive Survey Modal & Corner Dock** (`src/components/onboarding/GamifiedSurveyModal.tsx`):
  - Tactile numbered option cards (`1`–`4` with keyboard shortcut support), `"Something else..."` custom input, milestone interstitials, and persistent fixed bottom-right corner dock when minimized (`fixed bottom-5 right-5 z-50`).
- **Journey Tracker & Research JSON Importer** (`src/app/admin/methodology/page.tsx`):
  - Added live table of user survey progress, corner-dock state, sent drop-off email logs, manual reminder trigger button, and JSON node importer.

---

## [0.1.0] - 2026-11-28 — Release 1 MVP: 8-View Validation Workspace

### Added
- **Auth & Onboarding**: `/login`, `/register`, `AuthContext` with live `Guided` / `Advanced` mode toggle (`FR-002`).
- **Workspace Dashboard** (`/dashboard`): Multi-project cards with learning progress metrics, archive, and cascading delete (`US-12`).
- **8-View Project Workspace** (`/projects/[id]`): `OverviewTab`, `DiscoveryCoachTab`, `HypothesesRisksTab`, `ValidationPlanTab`, `ExperimentsTab`, `EvidenceVaultTab`, `InsightsTab`, and `DecisionTab`.
- **Methodology Library Admin** (`/admin/methodology`): View and edit versioned frameworks and experiment templates.
