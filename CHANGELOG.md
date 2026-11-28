# Changelog — IdeaEvidence Frontend

All notable changes to the Next.js frontend (`/frontend`) are documented in this file.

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
