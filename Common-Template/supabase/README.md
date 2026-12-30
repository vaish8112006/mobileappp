# Resumenest — Supabase Setup & RLS Verification

This folder contains the PostgreSQL schema and Row-Level Security (RLS) migrations for **Resumenest**.

## Tables Created (`migrations/0001_initial_schema.sql`)

| Table | Purpose | Access Policy |
|---|---|---|
| `public.profiles` | User profile, target role, preferred tone, onboarding state | `auth.uid() = id` |
| `public.career_breaks` | User career-break timeline entries with date constraints | `auth.uid() = user_id` |
| `public.saved_explanations` | Saved resume gap notes, job-application responses, spoken interview answers | `auth.uid() = user_id` |
| `public.practice_drafts` | User-editable interview practice drafts | `auth.uid() = user_id` |

No demo user accounts, sample career histories, or hardcoded secrets are inserted.

The initial migration enables RLS and defines per-operation policies for each
table. Migration `0002_api_integration.sql` also rejects explanation and practice
draft references to another user's career breaks, including writes made directly
through Supabase rather than through the API.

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
     - `SUPABASE_JWT_SECRET` *(optional; server-only. When unset, the API validates tokens with Supabase Auth.)*

## Verifying CRUD & RLS Isolation

In a non-production project, create two ordinary Supabase Auth users and copy
their user UUIDs from **Authentication → Users**. Replace the two UUID
placeholders in `tests/rls_crud_verification.sql`, then run that script in the
Supabase SQL Editor. It temporarily assumes the `authenticated` role and sets
each user's JWT subject claim while checking profile, career-break, and saved
explanation create/read/update/delete operations. It also checks that the
second user cannot read, update, delete, or reference the first user's records.
The script runs inside a transaction and rolls back its test data.

The script raises an exception if any check fails. For normal app-level
verification, configure the Expo app and backend as described above, then
exercise the same operations through the authenticated app; API requests forward
the user's token so PostgreSQL RLS remains active.
