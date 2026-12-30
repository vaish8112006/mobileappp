# Resumenest Mobile App

Resumenest is a React Native and Expo app written in TypeScript. It helps people
prepare clear, honest explanations for career breaks using only details they
choose to provide.

## Project structure

```text
Source-Code/
├── assets/           # Vector brand masters and app/platform PNG artwork
├── src/
│   ├── components/   # Shared UI and branding components
│   ├── features/     # Career-break categories, explanation, and practice logic
│   ├── navigation/   # Root stack, tabs, and typed route parameters
│   ├── screens/      # Auth, onboarding, timeline, preparation, and settings screens
│   ├── services/     # API, Supabase auth, local persistence, and export
│   ├── state/        # Shared app state and persistence orchestration
│   ├── theme/        # Colors, spacing, radii, and typography tokens
│   ├── types/        # Shared domain and navigation-independent types
│   └── utils/        # Date, ID, and validation helpers
├── App.tsx           # App providers and root navigator entry
├── index.ts          # Expo application registration
├── app.json          # Expo identity, platform, and launch-screen configuration
└── package.json      # Dependencies and app scripts
```

`src/utils/` is the utilities area; existing imports use the concise `utils`
name, so it is kept as-is rather than renaming files and rewriting imports.

## Design system

`src/theme/tokens.ts` defines the calm teal-and-sage palette, text styles,
4-point spacing scale, corner radii, semantic border treatments, soft elevation,
and responsive layout limits. Text and status colors are chosen for at least
WCAG AA contrast on their intended surfaces.

`src/components/UI.tsx` provides the shared `ScreenContainer`, `Card`,
`SectionHeader`, `Button`, and `InputField` primitives, plus reusable chip,
badge, empty, loading, and error states. The date picker uses the same input
dimensions and border tokens.

## Brand assets

The rising timeline bars, beacon, and supportive arc are the shared Resumenest
mark. `assets/brand-mark.svg` and `assets/brand-wordmark.svg` are the vector
masters; `src/components/BrandLogo.tsx` renders the same mark and wordmark in
the app. Expo uses `icon.png` and `favicon.png`, the transparent
`splash-icon.png`, and Android adaptive foreground, background, and monochrome
layers from the same artwork.

The app's data and backend are maintained separately from the mobile UI:

- `backend/` contains the FastAPI entry point, routers, authentication,
  repository, and service modules.
- `supabase/` contains the PostgreSQL schema and Row-Level Security migration.

## Run and validate

Run these commands from `Source-Code/`:

```powershell
npm ci
npx @expo/agent-cli dev --android
npx @expo/agent-cli typecheck
```

Use `npx @expo/agent-cli dev --ios` or `npx @expo/agent-cli dev --web` to run
on the other supported platforms.

## Supabase authentication

Copy `.env.example` to `.env` and set the Supabase project URL and publishable
or anon key. Never put a service-role key in an `EXPO_PUBLIC_*` variable. In
Supabase Authentication URL Configuration, allow `resumenest://reset-password`
as a redirect URL for password recovery. The app opens that link to verify the
recovery session, set a new password, and return to sign-in.
