# Resumenest — Supabase Setup & RLS Verification

This folder contains the PostgreSQL schema and Row-Level Security (RLS) migration for **Resumenest**.

## Tables Created (`migrations/0001_initial_schema.sql`)

| Table | Purpose | Access Policy |
|---|---|---|
| `public.profiles` | User profile, target role, preferred tone, onboarding state | `auth.uid() = id` |
| `public.career_breaks` | User career-break timeline entries with date constraints | `auth.uid() = user_id` |
| `public.saved_explanations` | Saved resume gap notes, job-application responses, spoken interview answers | `auth.uid() = user_id` |
| `public.practice_drafts` | User-editable interview practice drafts | `auth.uid() = user_id` |

No demo user accounts, sample career histories, or hardcoded secrets are inserted.

## Setup Steps

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. In **Authentication → Providers**, enable **Email** (and configure redirect URLs for password reset, e.g., `resumenest://reset-password`).
3. Open **SQL Editor → New Query**, run the migration files in order:
   `migrations/0001_initial_schema.sql`, then
   `migrations/0002_api_integration.sql`.
   *(Or run `supabase db push` with the Supabase CLI.)*
4. Copy your project values into local `.env` files (**never commit real `.env` files**):
   - Mobile (`Source-Code/.env`):
     - `EXPO_PUBLIC_SUPABASE_URL`
     - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
     - `EXPO_PUBLIC_API_BASE_URL`
   - Backend (`backend/.env`):
     - `SUPABASE_URL`
     - `SUPABASE_ANON_KEY`
     - `SUPABASE_JWT_SECRET` *(or JWKS verification — server-side only, never in the mobile app!)*

## Verifying CRUD & RLS Isolation

With two test users (`User A` and `User B`) created in your own Supabase project:

1. As `User A`: insert a row into `career_breaks`, read it back, update its `title`, and save a row in `saved_explanations`.
2. As `User B`: run `SELECT * FROM public.career_breaks` — confirm **0 rows** from `User A` are visible.
3. As `User B`: attempt `UPDATE` or `DELETE` on `User A`'s row ID — confirm **0 rows affected**.
4. As `User A`: confirm `DELETE` removes their row, and calling `select public.delete_own_account();` cascades and deletes their profile, career breaks, explanations, and practice drafts.
