# AGENTS.md — IdeaEvidence Frontend (Next.js App Router + Tailwind CSS)

This file provides essential context, UI/UX conventions, and verification commands for developers and AI coding agents working in `/frontend`.

---

## 1. Tech Stack & Directory Layout

- **Framework**: Next.js 15 (App Router, React 19, TypeScript)
- **Styling**: Tailwind CSS (`src/app/globals.css`) + `lucide-react` icons
- **Backend API Base**: `NEXT_PUBLIC_API_URL` (default `http://localhost:4000/api/v1`)
- **Port**: `3000`

### Key Files & Routes
- `src/lib/api.ts` — Typed `api` client with JWT `Authorization: Bearer` header injection
- `src/context/AuthContext.tsx` — Manages `user`, `profile`, and live `experienceMode` (`beginner | advanced`)
- `src/components/Navbar.tsx` — Minimalist top bar with `Guided` / `Advanced` mode switch
- `src/components/onboarding/GamifiedSurveyModal.tsx` — Adaptive branching survey popup + fixed bottom-right corner dock
- `src/components/project/` — 8 project validation workspace tabs:
  - `OverviewTab.tsx`, `DiscoveryCoachTab.tsx`, `HypothesesRisksTab.tsx`, `ValidationPlanTab.tsx`, `ExperimentsTab.tsx`, `EvidenceVaultTab.tsx`, `InsightsTab.tsx`, `DecisionTab.tsx`
- App Router Pages (`src/app/`):
  - `/` (`page.tsx`) — Lovable-style centered AI idea prompt landing page
  - `/login` (`login/page.tsx`) — Google OAuth first sign-in (GIS ID Token + local dev fallback) + email fallback
  - `/register` (`register/page.tsx`) — Email registration with Beginner/Advanced selector
  - `/dashboard` (`dashboard/page.tsx`) — Lovable-style AI chat workspace + validation roadmaps + `GamifiedSurveyModal`
  - `/projects/[id]` (`projects/[id]/page.tsx`) — 8-stage Validation Project Workspace (guided stepper in Beginner mode, full sidebar in Advanced mode)
  - `/admin/methodology` (`admin/methodology/page.tsx`) — User journey & drop-off email tracker, research JSON importer, and methodology library

---

## 2. Design & UX Rules

1. **Minimalist, Distraction-Free Palette**:
   - Stick to pure white (`#FFFFFF`), neutral slate (`#0F172A`, `#64748B`, `#E2E8F0`), and a single `#22C55E` progress bar for the gamified survey. Avoid noisy multi-color gradients or unnecessary badges.
2. **Survey Dock Persistence**:
   - Closing (`×`) `GamifiedSurveyModal` must minimize it to `fixed bottom-5 right-5 z-50` via `api.onboarding.toggleMinimize(true)` and keep it docked until `status === 'completed'`.
3. **Lossless Progressive Disclosure (`FR-002`, `BR-06`)**:
   - Toggling between `Guided` (`beginner`) and `Advanced` (`advanced`) in `Navbar` changes UI depth only; both modes read and write the exact same backend records.
4. **Hydration Safety (`layout.tsx`)**:
   - Keep `suppressHydrationWarning` on `<html>` and `<body>` in `src/app/layout.tsx` to prevent browser extensions (e.g., Grammarly) from triggering React hydration mismatch overlays.
5. **Dev Cache Note (`next.config.mjs`)**:
   - `webpack.cache = false` is enabled in `dev` mode to prevent stale webpack chunk errors. Do **not** run `npm run build` while `npm run dev` is actively serving from `.next` without restarting `dev` afterward.

---

## 3. Environment Variables (`frontend/.env.local`)

- `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — Optional in local dev; when set, loads `https://accounts.google.com/gsi/client` and renders the official Google Sign-In button.

---

## 4. Required Verification Commands

Before finishing any frontend change, run:
```bash
npx tsc --noEmit
npm run build
```
*(Note: If `npm run dev` is running, stop it before `npm run build` or clear `.next` and restart `npm run dev` afterward.)*
