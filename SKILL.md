# SKILL.md — IdeaEvidence Frontend Engineering Playbook

Use this skill guide when building or modifying pages, components, and API integrations in `/frontend`.

---

## Skill 1: Adding a New API Call in `src/lib/api.ts`

1. Always use `apiRequest<T>(path, options)` so the stored JWT (`localStorage.getItem('idea_evidence_token')`) and JSON headers are attached automatically.
2. Group new endpoints under the matching namespace (`api.auth`, `api.onboarding`, `api.notifications`, `api.projects`, `api.ai`, `api.hypotheses`, `api.methodology`, `api.experiments`, `api.evidence`).
3. Never hardcode `http://localhost:4000`; `API_BASE_URL` reads `process.env.NEXT_PUBLIC_API_URL`.

---

## Skill 2: Working with `GamifiedSurveyModal`

- The survey state is fetched via `api.onboarding.getState()` and passed as `surveyState` to `<GamifiedSurveyModal />`.
- When the user clicks Close (`×`), call `api.onboarding.toggleMinimize(true)`—do **not** unmount the component, so it seamlessly renders the fixed bottom-right corner widget (`fixed bottom-5 right-5 z-50`).
- Keyboard shortcuts `1`–`4` select options only when `isCustomFocused` is `false` so typing numbers in `"Something else..."` works normally.

---

## Skill 3: Supporting Both `Guided` and `Advanced` Modes

- Read `const { experienceMode } = useAuth();` in any workspace component.
- In `beginner` (`Guided`) mode: show plain-English prompts, tips, and step-by-step navigation.
- In `advanced` (`Advanced`) mode: show structured fields, risk scores, provenance details, and the full left sidebar.
- Both modes must submit to the exact same backend endpoints so switching modes never loses data (`BR-06`).

---

## Skill 4: Verification Checklist

After any frontend edit:
1. Run `npx tsc --noEmit` to verify zero TypeScript errors.
2. Run `npm run build` (if `npm run dev` is stopped) or verify affected routes return `HTTP 200` on the running dev server.
3. Update `frontend/CHANGELOG.md` with a concise summary of what changed.
