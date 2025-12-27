<!-- Copilot instructions for this repository -->
# Guidance for AI coding agents

This file contains focused, actionable guidance to help AI agents be productive in this Vite + React + TypeScript project.

## Big picture
- SPA built with Vite + React + TypeScript. Entry: [src/main.tsx](src/main.tsx#L1).
- Routing and app structure are defined in [src/App.tsx](src/App.tsx#L1) using `react-router-dom` and guarded by `UserContext` onboarding state.
- UI is componentized under `src/components/` (domain folders like `layout/`, `home/`, `study/`, and a `ui/` library of shadcn-style primitives).
- Layout: `MainLayout` ([src/components/layout/MainLayout.tsx](src/components/layout/MainLayout.tsx#L1)) sets `dir="rtl"` and composes `Sidebar`.

## Where to make changes
- Add pages under `src/pages/` and register routes in `src/App.tsx` (follow existing route shapes, e.g. `/tasks`, `/study-rooms`).
- Reusable UI primitives live in `src/components/ui/` — follow the established prop patterns (variants, `asChild`, `className`).
- App-level context/providers are in `src/contexts/` (ThemeContext, UserContext, TimerContext). Use these instead of creating ad-hoc global state.

## Build & run workflows
- Install: `npm i` (project expects Node/npm).
- Dev server: `npm run dev` (Vite). Vite config exposes server on port `8080` and `host: '::'` — use port 8080 when testing remote access: see [vite.config.ts](vite.config.ts#L1).
- Build: `npm run build` (and `npm run build:dev` for development-mode build).
- Preview production build: `npm run preview`.
- Lint: `npm run lint` (ESLint configured in root).

## Project-specific conventions & patterns
- Path alias `@` -> `./src` is configured in [vite.config.ts](vite.config.ts#L1). Use `@/` imports (e.g. `@/components/...`).
- RTL-first: Layout components use `dir="rtl"` and many strings are Arabic; preserve RTL and Arabic text direction when editing layout or CSS.
- Component tagging: `lovable-tagger` runs in development mode (see `vite.config.ts`) — changes to component files may be auto-tagged during `dev` runs.
- UI atom organization: `src/components/ui/*` implements shadcn-style primitives (buttons, dialogs, toasts). Prefer composition over rewriting.
- Icons: `lucide-react` is used across UI; import icons by name as in `Sidebar.tsx`.

## Integration points & important files
- Routing & pages: `src/App.tsx` and `src/pages/*`.
- Layout & navigation: `src/components/layout/MainLayout.tsx` and `src/components/layout/Sidebar.tsx`.
- Contexts and global providers: `src/contexts/ThemeContext.tsx`, `src/contexts/UserContext.tsx`, `src/contexts/TimerContext.tsx`.
- Query client: `@tanstack/react-query` is used in `src/App.tsx` — use `useQuery`/`useMutation` where appropriate and wrap long-lived requests with caching.
- Utilities: small helpers live in `src/lib/` (e.g. `src/lib/utils.ts`).

## Examples (follow these as templates)
- Add a new route: create `src/pages/MyPage.tsx`, then add a `<Route path="/my" element={<MyPage/>} />` in `src/App.tsx`.
- Use aliased import: `import { Button } from '@/components/ui/button';` (examples throughout `src/components/layout/Sidebar.tsx`).

## Safety & style
- Keep TypeScript strictness and existing patterns. Use existing UI primitives and `cn` utility for conditional classes (see `src/components/layout/Sidebar.tsx`).
- Avoid altering global layout direction unless explicitly required for a feature.

## Quick references
- Dev server: `npm run dev`
- Build: `npm run build` / `npm run build:dev`
- Lint: `npm run lint`
- Entry point: [src/main.tsx](src/main.tsx#L1)

If any section is unclear or you'd like more detail (tests, deployment, or state flows), tell me which area to expand.
